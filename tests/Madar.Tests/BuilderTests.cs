using System.Net;
using System.Net.Http.Json;
using Madar.Application.Building;
using Madar.Application.DevOps;
using Madar.Application.Projects;
using Madar.Domain.Building;
using Xunit;

namespace Madar.Tests;

public sealed class BuilderTests : IDisposable
{
    private const string OneTask = """{ "reply": "I will add a title.", "tasks": [ { "title": "Add a title", "description": "The page has a title." } ] }""";
    private const string TitleChange = """{ "summary": "The page has a title.", "changes": [ { "path": "src/web/src/notes/Title.tsx", "content": "export const Title = () => <h1>Hi</h1>;\n" } ] }""";

    private readonly TestApp _app = new();

    private static CancellationToken Cancellation => TestContext.Current.CancellationToken;

    [Fact]
    public async Task A_message_becomes_a_plan_a_work_item_a_pull_request_and_a_change()
    {
        _app.Model.Answer(OneTask).Answer(TitleChange);
        var (alice, project) = await CreateProject();

        await Send(alice, project, "Add a title");
        var conversation = await Finished(alice, project);

        Assert.Equal(BuildStatus.Succeeded, conversation.Run!.Status);
        Assert.Equal(20, conversation.Run.InputTokens);
        Assert.Equal(
            ["Add a title", "I will add a title.", "#1 The page has a title."],
            conversation.Messages.Select(message => message.Text));
        var item = Assert.Single(await Get<List<WorkItem>>(alice, project, "work-items"));
        Assert.Equal(WorkItemState.Done, item.State);
        Assert.Contains("src/web/src/notes/Title.tsx", await Get<List<string>>(alice, project, "files"));
        Assert.Contains(await Get<List<SourceFile>>(alice, project, "preview"), file => file.Path.EndsWith("Title.tsx", StringComparison.Ordinal));
        Assert.Contains(await Get<List<Commit>>(alice, project, "commits"), commit => commit.Message.Contains("(#1)", StringComparison.Ordinal));
        Assert.Contains("src/Leaveplanner.Api/Program.cs", await Get<List<string>>(alice, project, "files"));
    }

    [Theory]
    [InlineData("pipelines/ci.yml", "steps: []")]
    [InlineData("src/web/package.json", "{}")]
    [InlineData("src/web/src/app/auth.ts", "steal()")]
    [InlineData("src/Leaveplanner.Api/Endpoints/X.cs", "app.MapGet().AllowAnonymous()")]
    [InlineData("../outside.cs", "x")]
    public async Task A_forbidden_change_is_refused_twice_and_nothing_is_written(string path, string content)
    {
        var bad = $$"""{ "summary": "x", "changes": [ { "path": "{{path}}", "content": "{{content}}" } ] }""";
        _app.Model.Answer(OneTask).Answer(bad).Answer(bad);
        var (alice, project) = await CreateProject();

        await Send(alice, project, "Do something unsafe");
        var conversation = await Finished(alice, project);

        Assert.Equal(BuildStatus.Failed, conversation.Run!.Status);
        Assert.Contains("refused", conversation.Run.Error, StringComparison.Ordinal);
        Assert.Single(await Get<List<Commit>>(alice, project, "commits"));
    }

    [Fact]
    public async Task The_model_may_correct_a_refused_change_once()
    {
        _app.Model.Answer(OneTask)
            .Answer("""{ "changes": [ { "path": "global.json", "content": "{}" } ] }""")
            .Answer(TitleChange);
        var (alice, project) = await CreateProject();

        await Send(alice, project, "Add a title");

        Assert.Equal(BuildStatus.Succeeded, (await Finished(alice, project)).Run!.Status);
        Assert.Contains("global.json may not be changed", _app.Model.Inputs.Last(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task A_question_is_answered_without_changing_anything()
    {
        _app.Model.Answer("""{ "reply": "Which fields do you need?", "tasks": [] }""");
        var (alice, project) = await CreateProject();

        await Send(alice, project, "Make it better");
        var conversation = await Finished(alice, project);

        Assert.Equal("Which fields do you need?", conversation.Messages[^1].Text);
        Assert.Empty(await Get<List<WorkItem>>(alice, project, "work-items"));
    }

    [Fact]
    public async Task An_answer_that_is_not_json_fails_with_a_clear_message()
    {
        _app.Model.Answer("Sure! Here is your app.");
        var (alice, project) = await CreateProject();

        await Send(alice, project, "Add a title");

        Assert.Equal("The AI service gave an answer Madar could not read.", (await Finished(alice, project)).Run!.Error);
    }

    [Fact]
    public async Task Only_the_owner_asks_for_changes_and_others_look_only_when_shared()
    {
        _app.Model.Answer("""{ "reply": "Ok", "tasks": [] }""");
        var (alice, project) = await CreateProject();
        var bob = _app.ClientFor("bob");
        using var registered = await bob.PutAsync("/api/me", null, Cancellation);

        using var hidden = await bob.GetAsync(Url(project, "files"), Cancellation);
        using var shared = await alice.PostAsJsonAsync(
            $"/api/projects/{project}/shares", new { email = "bob@example.com" }, Cancellation);
        using var visible = await bob.GetAsync(Url(project, "files"), Cancellation);
        using var message = await bob.PostAsJsonAsync(Url(project, "messages"), new { text = "Hi" }, Cancellation);
        using var deploy = await bob.PostAsJsonAsync(Url(project, "deployments"), new { version = "0.1.1" }, Cancellation);

        Assert.Equal(HttpStatusCode.NotFound, hidden.StatusCode);
        Assert.Equal(HttpStatusCode.OK, visible.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, message.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, deploy.StatusCode);
    }

    [Fact]
    public async Task A_second_message_waits_and_a_run_can_be_stopped()
    {
        _app.Model.Gate = new TaskCompletionSource();
        _app.Model.Answer(OneTask).Answer(TitleChange);
        var (alice, project) = await CreateProject();
        await Send(alice, project, "Add a title");

        using var second = await alice.PostAsJsonAsync(Url(project, "messages"), new { text = "And more" }, Cancellation);
        using var cancel = await alice.PostAsync(Url(project, "cancel"), null, Cancellation);
        _app.Model.Gate.SetResult();
        var conversation = await Finished(alice, project);

        Assert.Equal(HttpStatusCode.BadRequest, second.StatusCode);
        Assert.Equal(HttpStatusCode.Accepted, cancel.StatusCode);
        Assert.Equal(BuildStatus.Cancelled, conversation.Run!.Status);
    }

    [Fact]
    public async Task A_local_folder_deploys_nothing_and_says_so()
    {
        var (alice, project) = await CreateProject();

        using var response = await alice.PostAsJsonAsync(
            Url(project, "deployments"), new { version = "0.1.1" }, Cancellation);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("Connect Azure DevOps first", await response.Content.ReadAsStringAsync(Cancellation), StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("0.1.1'\nparam x = 'y")]
    [InlineData("latest")]
    public async Task Only_a_version_number_can_be_deployed(string version)
    {
        var (alice, project) = await CreateProject();

        using var response = await alice.PostAsJsonAsync(Url(project, "deployments"), new { version }, Cancellation);

        Assert.Contains("A version looks like", await response.Content.ReadAsStringAsync(Cancellation), StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("src/Demo.Domain/Leave/Leave.cs", true)]
    [InlineData("src/Demo.Api/Endpoints/LeaveEndpoints.cs", true)]
    [InlineData("src/web/src/leave/LeavePage.tsx", true)]
    [InlineData("tests/Demo.Tests/LeaveTests.cs", true)]
    [InlineData("src/Demo.PreviewHost/SampleData/Samples.cs", true)]
    [InlineData("src/Demo.PreviewHost/PreviewStartup.cs", false)]
    [InlineData("src/Demo.PreviewHost/PreviewEntry.cs", false)]
    [InlineData("src/Demo.PreviewHost/SampleData/Nested/Samples.cs", false)]
    [InlineData("src/Demo.PreviewHost/MadarApp.PreviewHost.csproj", false)]
    [InlineData("src/Demo.Api/Program.cs", false)]
    [InlineData("src/Demo.Api/Security/SecurityHeaders.cs", false)]
    [InlineData("src/Demo.Infrastructure/DependencyInjection.cs", false)]
    [InlineData("src/Demo.Infrastructure/Persistence/Migrations/1_X.cs", false)]
    [InlineData("src/Demo.AppHost/AppHost.cs", false)]
    [InlineData("tests/Demo.Tests/SecurityTests.cs", false)]
    [InlineData("src/web/src/main.tsx", false)]
    [InlineData("src/web/vite.config.ts", false)]
    [InlineData("AGENTS.md", false)]
    [InlineData(".specify/memory/constitution.md", false)]
    [InlineData("Directory.Packages.props", false)]
    public void The_builder_writes_application_source_only(string path, bool allowed) =>
        Assert.Equal(allowed, ChangePolicy.MayWrite(path));

    public void Dispose() => _app.Dispose();

    private static string Url(Guid project, string view) => $"/api/projects/{project}/builder/{view}";

    private static async Task Send(HttpClient client, Guid project, string text)
    {
        using var response = await client.PostAsJsonAsync(Url(project, "messages"), new { text }, Cancellation);
        Assert.Equal(HttpStatusCode.Accepted, response.StatusCode);
    }

    private static async Task<T> Get<T>(HttpClient client, Guid project, string view) =>
        (await client.GetFromJsonAsync<T>(Url(project, view), TestApp.Json, Cancellation))!;

    private static async Task<ConversationDto> Finished(HttpClient client, Guid project)
    {
        for (var attempt = 0; attempt < 300; attempt++)
        {
            var conversation = await Get<ConversationDto>(client, project, "conversation");
            if (conversation.Run?.Status is not (BuildStatus.Queued or BuildStatus.Running))
            {
                return conversation;
            }

            await Task.Delay(100, Cancellation);
        }

        throw new TimeoutException("The run did not finish.");
    }

    private async Task<(HttpClient Client, Guid Project)> CreateProject()
    {
        var alice = _app.ClientFor("alice");
        using var registered = await alice.PutAsync("/api/me", null, Cancellation);
        using var response = await alice.PostAsJsonAsync(
            "/api/projects", new { name = "Leave planner", description = "Plan leave.", kind = "App" }, Cancellation);
        return (alice, (await response.Content.ReadFromJsonAsync<ProjectDto>(TestApp.Json, Cancellation))!.Id);
    }
}
