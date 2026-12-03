using System.Net;
using System.Net.Http.Json;
using Madar.Application.Projects;
using Madar.Domain.Projects;
using Xunit;

namespace Madar.Tests;

public sealed class ProjectsTests : IDisposable
{
    private const string Url = "/api/projects";

    private readonly TestApp _app = new();

    private static CancellationToken Cancellation => TestContext.Current.CancellationToken;

    [Fact]
    public async Task A_project_is_seen_by_its_owner_and_the_people_it_is_shared_with()
    {
        var alice = await SignIn("alice");
        var bob = await SignIn("bob");
        var carol = await SignIn("carol");
        var project = await Create(alice);

        Assert.Empty(await List(bob));

        using var shared = await Share(alice, project.Id, "BOB@example.com ".Trim());

        Assert.Equal(HttpStatusCode.OK, shared.StatusCode);
        Assert.True(Assert.Single(await List(alice)).IsMine);
        var seenByBob = Assert.Single(await List(bob));
        Assert.False(seenByBob.IsMine);
        Assert.Equal("alice", seenByBob.OwnerName);
        Assert.Empty(await List(carol));
    }

    [Fact]
    public async Task Removing_a_share_hides_the_project_again()
    {
        var alice = await SignIn("alice");
        var bob = await SignIn("bob");
        var project = await Create(alice);
        using var shared = await Share(alice, project.Id, "bob@example.com");

        using var removed = await alice.DeleteAsync($"{Url}/{project.Id}/shares/bob", Cancellation);

        Assert.Equal(HttpStatusCode.NoContent, removed.StatusCode);
        Assert.Empty(await List(bob));
    }

    [Fact]
    public async Task Only_the_owner_manages_sharing()
    {
        var alice = await SignIn("alice");
        var bob = await SignIn("bob");
        await SignIn("carol");
        var project = await Create(alice);
        using var shared = await Share(alice, project.Id, "bob@example.com");

        using var read = await bob.GetAsync($"{Url}/{project.Id}/shares", Cancellation);
        using var share = await Share(bob, project.Id, "carol@example.com");
        using var remove = await bob.DeleteAsync($"{Url}/{project.Id}/shares/bob", Cancellation);

        Assert.Equal(HttpStatusCode.NotFound, read.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, share.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, remove.StatusCode);
        var shares = await alice.GetFromJsonAsync<List<ProjectShareDto>>($"{Url}/{project.Id}/shares", Cancellation);
        Assert.Equal("bob", Assert.Single(shares!).UserId);
    }

    [Fact]
    public async Task The_owner_moves_a_project_between_in_progress_and_live()
    {
        var alice = await SignIn("alice");
        var project = await Create(alice);
        Assert.Null(project.LiveSince);

        using var live = await alice.PutAsync($"{Url}/{project.Id}/live", null, Cancellation);
        var since = Assert.Single(await List(alice)).LiveSince;
        using var again = await alice.PutAsync($"{Url}/{project.Id}/live", null, Cancellation);

        Assert.Equal(HttpStatusCode.NoContent, live.StatusCode);
        Assert.NotNull(since);
        Assert.Equal(since, Assert.Single(await List(alice)).LiveSince);

        using var back = await alice.DeleteAsync($"{Url}/{project.Id}/live", Cancellation);
        Assert.Null(Assert.Single(await List(alice)).LiveSince);
    }

    [Fact]
    public async Task Someone_a_project_is_shared_with_cannot_change_its_status()
    {
        var alice = await SignIn("alice");
        var bob = await SignIn("bob");
        var project = await Create(alice);
        using var shared = await Share(alice, project.Id, "bob@example.com");

        using var response = await bob.PutAsync($"{Url}/{project.Id}/live", null, Cancellation);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Null(Assert.Single(await List(bob)).LiveSince);
    }

    [Fact]
    public async Task Favorites_are_personal()
    {
        var alice = await SignIn("alice");
        var bob = await SignIn("bob");
        var project = await Create(alice);
        using var shared = await Share(alice, project.Id, "bob@example.com");

        for (var click = 0; click < 2; click++)
        {
            using var added = await bob.PutAsync($"{Url}/{project.Id}/favorite", null, Cancellation);
            Assert.Equal(HttpStatusCode.NoContent, added.StatusCode);
        }

        Assert.True(Assert.Single(await List(bob)).IsFavorite);
        Assert.False(Assert.Single(await List(alice)).IsFavorite);

        using var removed = await bob.DeleteAsync($"{Url}/{project.Id}/favorite", Cancellation);
        Assert.False(Assert.Single(await List(bob)).IsFavorite);
    }

    [Fact]
    public async Task A_project_that_is_not_visible_cannot_be_a_favorite_and_a_favorite_gives_no_access()
    {
        var alice = await SignIn("alice");
        var bob = await SignIn("bob");
        var project = await Create(alice);

        using var hidden = await bob.PutAsync($"{Url}/{project.Id}/favorite", null, Cancellation);
        Assert.Equal(HttpStatusCode.NotFound, hidden.StatusCode);

        using var shared = await Share(alice, project.Id, "bob@example.com");
        using var added = await bob.PutAsync($"{Url}/{project.Id}/favorite", null, Cancellation);
        using var unshared = await alice.DeleteAsync($"{Url}/{project.Id}/shares/bob", Cancellation);

        Assert.Equal(HttpStatusCode.NoContent, added.StatusCode);
        Assert.Empty(await List(bob));
    }

    [Theory]
    [InlineData("nobody@example.com")]
    [InlineData("alice@example.com")]
    [InlineData("not an email")]
    public async Task Sharing_with_an_unknown_person_or_yourself_is_rejected(string email)
    {
        var alice = await SignIn("alice");
        var project = await Create(alice);

        using var response = await Share(alice, project.Id, email);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Theory]
    [InlineData("", "Description", "App")]
    [InlineData("Name", "", "App")]
    [InlineData("Name", "Description", "Spaceship")]
    public async Task Invalid_projects_are_rejected(string name, string description, string kind)
    {
        using var response = await _app.ClientFor("alice").PostAsJsonAsync(
            Url, new { name, description, kind }, Cancellation);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Projects_require_sign_in()
    {
        using var response = await _app.CreateClient().GetAsync(Url, Cancellation);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    public void Dispose() => _app.Dispose();

    private async Task<HttpClient> SignIn(string user)
    {
        var client = _app.ClientFor(user);
        for (var visit = 0; visit < 2; visit++)
        {
            using var response = await client.PutAsync("/api/me", null, Cancellation);
            Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        }

        return client;
    }

    private static async Task<ProjectDto> Create(HttpClient client)
    {
        using var response = await client.PostAsJsonAsync(
            Url, new { name = "Leave planner", description = "Plan team leave.", kind = "Agent" }, Cancellation);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var project = await response.Content.ReadFromJsonAsync<ProjectDto>(TestApp.Json, Cancellation);
        Assert.Equal(ProjectKind.Agent, project!.Kind);
        return project;
    }

    private static Task<HttpResponseMessage> Share(HttpClient client, Guid project, string email) =>
        client.PostAsJsonAsync($"{Url}/{project}/shares", new { email }, Cancellation);

    private static async Task<List<ProjectDto>> List(HttpClient client) =>
        (await client.GetFromJsonAsync<List<ProjectDto>>(Url, TestApp.Json, Cancellation))!;
}
