using System.Net;
using System.Text;
using System.Text.Json.Nodes;
using Azure.Core;
using Madar.Application.DevOps;
using Madar.Domain.Administration;
using Madar.Infrastructure.DevOps;
using Madar.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace Madar.Tests;

/// <summary>Checks the requests Madar sends. The answers follow the documented API; no real organization is involved.</summary>
public sealed class AzureDevOpsTests : IDisposable
{
    private readonly FakeServer _server = new();
    private readonly AppDbContext _db = new(new DbContextOptionsBuilder<AppDbContext>()
        .UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);

    private static CancellationToken Cancellation => TestContext.Current.CancellationToken;

    [Fact]
    public async Task Creating_a_repository_adds_its_pipeline_and_makes_the_policies_blocking()
    {
        _server.Answer("POST git/repositories?", """{ "id": "repo-1" }""");
        _server.Answer("POST git/repositories/repo-1/pushes", "{}");
        _server.Answer("POST pipelines", """{ "id": 7 }""");
        _server.Answer("POST policy/configurations", "{}");

        await DevOps().CreateAsync("demo", [new("pipelines/ci.yml", "steps: []")], Cancellation);

        var policies = _server.Bodies("POST policy/configurations");
        Assert.Equal(2, policies.Count);
        Assert.All(policies, policy => Assert.True(policy["isBlocking"]!.GetValue<bool>()));
        Assert.Equal("/pipelines/ci.yml", _server.Bodies("POST pipelines")[0]["configuration"]!["path"]!.GetValue<string>());
    }

    [Fact]
    public async Task A_pull_request_is_linked_to_its_work_item_and_completes_by_itself()
    {
        _server.Answer("GET git/repositories/demo/items", """{ "value": [ { "path": "/a.txt", "gitObjectType": "blob" } ] }""");
        _server.Answer("GET git/repositories/demo/refs", """{ "value": [ { "objectId": "abc" } ] }""");
        _server.Answer("POST git/repositories/demo/refs", """{ "value": [] }""");
        _server.Answer("POST git/repositories/demo/pushes", "{}");
        _server.Answer("GET git/repositories/demo/pullrequests", """{ "value": [] }""");
        _server.Answer("POST git/repositories/demo/pullrequests", """{ "pullRequestId": 5, "title": "T", "status": "active", "repository": { "id": "r1", "project": { "id": "p1" } }, "createdBy": { "id": "me" } }""");
        _server.Answer("PATCH git/repositories/demo/pullrequests/5", "{}");
        _server.Answer("GET wit/workitems/9", """{ "id": 9, "relations": [] }""");
        _server.Answer("PATCH wit/workitems/9", "{}");

        var pull = await DevOps().OpenPullRequestAsync(
            "demo", "task/9-t", "T", 9, [new("a.txt", "x"), new("b.txt", "y"), new("c.txt", null)], Cancellation);

        Assert.Equal(PullRequestState.Open, pull.State);
        var changes = _server.Bodies("POST git/repositories/demo/pushes")[0]["commits"]![0]!["changes"]!.AsArray();
        Assert.Equal(["edit", "add", "delete"], changes.Select(change => change!["changeType"]!.GetValue<string>()));
        var opened = _server.Bodies("POST git/repositories/demo/pullrequests")[0];
        Assert.Equal("9", opened["workItemRefs"]![0]!["id"]!.GetValue<string>());
        var link = _server.Bodies("PATCH wit/workitems/9")[0][0]!["value"]!;
        Assert.Equal("vstfs:///Git/PullRequestId/p1%2Fr1%2F5", link["url"]!.GetValue<string>());
        var completion = _server.Bodies("PATCH git/repositories/demo/pullrequests/5")[0];
        Assert.Equal("me", completion["autoCompleteSetBy"]!["id"]!.GetValue<string>());
        Assert.True(completion["completionOptions"]!["transitionWorkItems"]!.GetValue<bool>());
    }

    [Fact]
    public async Task A_link_Azure_DevOps_already_made_is_not_added_again()
    {
        _server.Answer("GET git/repositories/demo/items", """{ "value": [] }""");
        _server.Answer("GET git/repositories/demo/refs", """{ "value": [ { "objectId": "abc" } ] }""");
        _server.Answer("POST git/repositories/demo/refs", """{ "value": [] }""");
        _server.Answer("POST git/repositories/demo/pushes", "{}");
        _server.Answer("GET git/repositories/demo/pullrequests", """{ "value": [] }""");
        _server.Answer("POST git/repositories/demo/pullrequests", """{ "pullRequestId": 5, "title": "T", "status": "active", "repository": { "id": "r1", "project": { "id": "p1" } }, "createdBy": { "id": "me" } }""");
        _server.Answer("PATCH git/repositories/demo/pullrequests/5", "{}");
        _server.Answer("GET wit/workitems/9", """{ "id": 9, "relations": [ { "rel": "ArtifactLink", "url": "vstfs:///Git/PullRequestId/p1%2fr1%2f5" } ] }""");

        await DevOps().OpenPullRequestAsync("demo", "task/9-t", "T", 9, [new("a.txt", "x")], Cancellation);

        Assert.Empty(_server.Bodies("PATCH wit/workitems/9"));
    }

    [Fact]
    public async Task A_retry_continues_with_the_pull_request_it_already_opened()
    {
        _server.Answer("GET git/repositories/demo/pullrequests", """{ "value": [ { "pullRequestId": 5, "title": "T", "status": "active" } ] }""");

        var pull = await DevOps().OpenPullRequestAsync("demo", "task/9-t", "T", 9, [new("a.txt", "x")], Cancellation);

        Assert.Equal(5, pull.Id);
        Assert.Empty(_server.Bodies("POST git/repositories/demo/refs"));
    }

    [Fact]
    public async Task A_refusal_carries_the_reason_Azure_DevOps_gives()
    {
        _server.Answer("GET git/repositories/demo", """{ "message": "TF401179: An active pull request already exists." }""", HttpStatusCode.Conflict);

        var error = await Assert.ThrowsAsync<DevOpsException>(() => DevOps().ExistsAsync("demo", Cancellation));

        Assert.Equal("Azure DevOps refused the request (409): TF401179: An active pull request already exists.", error.Message);
    }

    [Theory]
    [InlineData("failed", "error CS1002: ; expected", 1)]
    [InlineData("failed", "A migration was added. The next run checks it.", 0)]
    [InlineData("succeeded", "not read", 0)]
    public async Task A_pull_request_reports_why_its_checks_failed(string result, string message, int problems)
    {
        _server.Answer("GET git/repositories/demo/pullrequests/5", """{ "pullRequestId": 5, "title": "T", "status": "active" }""");
        _server.Answer("GET build/builds", $$"""{ "value": [ { "id": 8, "result": "{{result}}" } ] }""");
        _server.Answer("GET build/builds/8/timeline", $$"""{ "records": [ { "issues": [ { "type": "error", "message": "{{message}}" } ] }, { } ] }""");

        var pull = await DevOps().GetPullRequestAsync("demo", 5, Cancellation);

        Assert.Equal(problems, pull.Problems.Count);
    }

    [Fact]
    public async Task Work_item_states_come_from_the_process_template()
    {
        _server.Answer("GET wit/workitemtypes/Task/states", """
            { "value": [ { "name": "To Do", "category": "Proposed" }, { "name": "Doing", "category": "InProgress" }, { "name": "Done", "category": "Completed" } ] }
            """);
        _server.Answer("PATCH wit/workitems/3", "{}");
        _server.Answer("POST wit/wiql", """{ "workItems": [ { "id": 3 } ] }""");
        _server.Answer("GET wit/workitems", """
            { "value": [ { "id": 3, "fields": { "System.Title": "T", "System.Description": "<p>a &amp; b</p>", "System.State": "Doing" } } ] }
            """);

        await DevOps().SetStateAsync("demo", 3, WorkItemState.Done, Cancellation);
        var item = Assert.Single(await DevOps().ListAsync("demo", Cancellation));

        Assert.Equal("Done", _server.Bodies("PATCH wit/workitems/3")[0][0]!["value"]!.GetValue<string>());
        Assert.Equal(WorkItemState.Active, item.State);
        Assert.Equal("a & b", item.Description);
        Assert.Contains("madar-demo", _server.Bodies("POST wit/wiql")[0]["query"]!.GetValue<string>(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task Registering_a_project_adds_it_to_the_platform_once()
    {
        _server.Answer("GET git/repositories/madar-gitops/items", """{ "value": [ { "path": "/platform/projects.json", "gitObjectType": "blob" } ], "content": "[ { \"name\": \"madar\" } ]" }""");
        _server.Answer("POST wit/workitems/$Task", """{ "id": 4 }""");
        _server.Answer("GET git/repositories/madar-gitops/refs", """{ "value": [ { "objectId": "abc" } ] }""");
        _server.Answer("POST git/repositories/madar-gitops/refs", "{}");
        _server.Answer("POST git/repositories/madar-gitops/pushes", "{}");
        _server.Answer("GET git/repositories/madar-gitops/pullrequests", """{ "value": [] }""");
        _server.Answer("POST git/repositories/madar-gitops/pullrequests", """{ "pullRequestId": 5, "title": "T", "repository": { "id": "r1", "project": { "id": "p1" } }, "createdBy": { "id": "me" } }""");
        _server.Answer("PATCH git/repositories/madar-gitops/pullrequests/5", "{}");
        _server.Answer("GET wit/workitems/4", """{ "id": 4 }""");
        _server.Answer("PATCH wit/workitems/4", "{}");

        await DevOps().RegisterAsync("leave-planner", Cancellation);
        await DevOps().RegisterAsync("madar", Cancellation);

        var push = Assert.Single(_server.Bodies("POST git/repositories/madar-gitops/pushes"));
        var content = push["commits"]![0]!["changes"]![0]!["newContent"]!["content"]!.GetValue<string>();
        var added = JsonNode.Parse(content)!.AsArray()[1]!;
        Assert.Equal("leave-planner", added["name"]!.GetValue<string>());
        Assert.Equal("leave_planner", added["schema"]!.GetValue<string>());
    }

    [Fact]
    public async Task A_registration_waiting_for_review_is_not_opened_again()
    {
        _server.Answer("GET git/repositories/madar-gitops/items", """{ "value": [ { "path": "/platform/projects.json", "gitObjectType": "blob" } ], "content": "[ { \"name\": \"madar\" } ]" }""");
        _server.Answer("GET git/repositories/madar-gitops/pullrequests", """{ "value": [ { "pullRequestId": 22, "title": "Register review", "status": "active" } ] }""");

        await DevOps().RegisterAsync("review", Cancellation);

        Assert.Empty(_server.Bodies("POST wit/workitems/$Task"));
        Assert.Empty(_server.Bodies("POST git/repositories/madar-gitops/refs"));
    }

    [Fact]
    public async Task The_live_version_is_what_the_last_deployment_ran()
    {
        _server.Answer("GET git/repositories/demo", """{ "id": "app" }""");
        _server.Answer("GET git/repositories/demo-gitops", """{ "id": "gitops" }""");
        _server.Answer("GET build/builds", """
            { "value": [ { "definition": { "name": "demo-gitops" }, "buildNumber": "1", "result": "succeeded", "startTime": "2026-12-02T10:00:00Z" } ] }
            """);
        _server.Answer("GET git/repositories/demo-gitops/items", """{ "content": "param imageTag = '0.1.4'\n" }""");

        var live = await DevOps().GetLiveAsync("demo", Cancellation);

        Assert.Equal(new LiveVersion("0.1.4", "succeeded", "https://ca-demo-test.apps.example"), live);
    }

    [Theory]
    [InlineData(HttpStatusCode.Found)]
    [InlineData(HttpStatusCode.Unauthorized)]
    public async Task Being_sent_to_sign_in_is_reported_as_no_access(HttpStatusCode status)
    {
        _server.Answer("GET git/repositories/demo", "<html>", status);

        var exception = await Assert.ThrowsAsync<DevOpsException>(() => DevOps().ExistsAsync("demo", Cancellation));

        Assert.Contains("does not have access", exception.Message, StringComparison.Ordinal);
    }

    [Fact]
    public async Task Without_an_organization_it_asks_for_an_administrator()
    {
        var devOps = new AzureDevOps(new HttpClient(_server), new FakeCredential(), _db, new("Madar", "madar-gitops", "apps.example"));

        var exception = await Assert.ThrowsAsync<DevOpsException>(() => devOps.ExistsAsync("demo", Cancellation));

        Assert.Contains("administrator", exception.Message, StringComparison.Ordinal);
    }

    public void Dispose()
    {
        _db.Dispose();
        _server.Dispose();
    }

    private AzureDevOps DevOps()
    {
        if (!_db.PlatformSettings.Any())
        {
            _db.PlatformSettings.Add(PlatformSettings.Create(Guid.NewGuid(), "contoso", null, null, "admin", DateTimeOffset.UtcNow));
            _db.SaveChanges();
        }

        return new AzureDevOps(new HttpClient(_server), new FakeCredential(), _db, new("Madar", "madar-gitops", "apps.example"));
    }

    private sealed class FakeCredential : TokenCredential
    {
        public override AccessToken GetToken(TokenRequestContext requestContext, CancellationToken cancellationToken) =>
            new("token", DateTimeOffset.MaxValue);

        public override ValueTask<AccessToken> GetTokenAsync(
            TokenRequestContext requestContext,
            CancellationToken cancellationToken) => ValueTask.FromResult(GetToken(requestContext, cancellationToken));
    }

    private sealed class FakeServer : HttpMessageHandler
    {
        private const string Root = "/contoso/Madar/_apis/";

        private readonly List<(string Request, string Json, HttpStatusCode Status)> _answers = [];
        private readonly List<(string Request, JsonNode? Body)> _received = [];

        public void Answer(string request, string json, HttpStatusCode status = HttpStatusCode.OK) =>
            _answers.Add((request, json, status));

        public List<JsonNode> Bodies(string request) =>
            [.. _received.Where(received => Matches(received.Request, request)).Select(received => received.Body!)];

        protected override async Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
            Assert.Equal("Bearer", request.Headers.Authorization?.Scheme);
            Assert.StartsWith(Root, request.RequestUri!.AbsolutePath, StringComparison.Ordinal);
            var name = $"{request.Method} {request.RequestUri.PathAndQuery[Root.Length..]}";
            var body = request.Content is null
                ? null
                : JsonNode.Parse(await request.Content.ReadAsStringAsync(cancellationToken));
            _received.Add((name, body));
            var answer = _answers.Where(candidate => Matches(name, candidate.Request))
                .OrderByDescending(candidate => candidate.Request.Length)
                .FirstOrDefault();
            Assert.False(answer.Request is null, $"Unexpected request: {name}");
            return new HttpResponseMessage(answer.Status)
            {
                Content = new StringContent(answer.Json, Encoding.UTF8, "application/json"),
            };
        }

        private static bool Matches(string request, string prefix) =>
            request.StartsWith(prefix, StringComparison.Ordinal)
            && (prefix.EndsWith('?') || request.Length == prefix.Length || request[prefix.Length] is '?');
    }
}
