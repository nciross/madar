using System.Net;
using System.Net.Http.Json;
using Madar.Application.Previews;
using Madar.Application.Projects;
using Madar.Domain.Building;
using Madar.Domain.Previews;
using Madar.Infrastructure.Persistence;
using Madar.Infrastructure.Previews;
using Mediator;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Madar.Tests;

public sealed class PreviewTests : IDisposable
{
    private const string Commit = "0123456789abcdef0123456789abcdef01234567";
    private static readonly DateTimeOffset Now = new(2026, 12, 5, 9, 0, 0, TimeSpan.Zero);

    private readonly TestApp _app = new();

    private static CancellationToken Cancellation => TestContext.Current.CancellationToken;

    [Fact]
    public async Task The_version_follows_the_task_branch_while_the_AI_writes_it()
    {
        var (alice, project) = await CreateProject();
        var runId = await StartRun(project, run => run.Wrote("task/7-add-a-form", Commit));

        var during = await Version(alice, project);
        await ChangeRun(runId, run => run.Finish(BuildStatus.Succeeded, null, DateTimeOffset.UtcNow));
        var after = await Version(alice, project);

        Assert.Equal(new PreviewVersionDto("task", "task/7-add-a-form", Commit, true, null), during);
        Assert.Equal(new PreviewVersionDto("main", null, null, false, null), after);
    }

    [Fact]
    public async Task Between_two_tasks_the_version_is_main_and_still_running()
    {
        var (alice, project) = await CreateProject();
        await StartRun(project, _ => { });

        Assert.Equal(new PreviewVersionDto("main", null, null, true, null), await Version(alice, project));
    }

    [Fact]
    public async Task Someone_the_project_is_not_shared_with_gets_nothing()
    {
        var (_, project) = await CreateProject();
        await StartRun(project, run => run.Wrote("task/7-add-a-form", Commit));
        var bob = _app.ClientFor("bob");

        using var response = await bob.GetAsync(Url(project), Cancellation);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Theory]
    [InlineData(Commit, HttpStatusCode.OK)]
    [InlineData("1111111111111111111111111111111111111111", HttpStatusCode.NotFound)]
    [InlineData("main", HttpStatusCode.NotFound)]
    [InlineData("../../etc", HttpStatusCode.NotFound)]
    public async Task The_sources_of_a_commit_are_given_only_for_the_task_being_written(
        string commit,
        HttpStatusCode expected)
    {
        var (alice, project) = await CreateProject();
        await StartRun(project, run => run.Wrote("task/7-add-a-form", Commit));

        using var response = await alice.GetAsync(
            $"/api/projects/{project}/builder/preview?commit={Uri.EscapeDataString(commit)}", Cancellation);

        Assert.Equal(expected, response.StatusCode);
    }

    [Fact]
    public async Task A_ticket_is_handed_out_once_and_only_its_hash_is_kept()
    {
        var (alice, project) = await CreateProject();

        using var response = await alice.PostAsync($"/api/projects/{project}/builder/preview/ticket", null, Cancellation);
        var secret = (await response.Content.ReadFromJsonAsync<TicketBody>(TestApp.Json, Cancellation))!.Ticket;

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(43, secret.Length);
        using var scope = _app.Services.CreateScope();
        var stored = Assert.Single(scope.ServiceProvider.GetRequiredService<AppDbContext>().PreviewTickets);
        Assert.Equal(PreviewTicket.HashOf(secret), stored.Hash);
        Assert.Equal((project, "alice"), (stored.ProjectId, stored.UserId));
        Assert.InRange(stored.ExpiresAt - DateTimeOffset.UtcNow, TimeSpan.FromMinutes(29), TimeSpan.FromMinutes(30));
    }

    [Fact]
    public async Task Only_people_who_see_the_project_get_a_ticket()
    {
        var (alice, project) = await CreateProject();
        var bob = _app.ClientFor("bob");
        using var registered = await bob.PutAsync("/api/me", null, Cancellation);

        using var hidden = await bob.PostAsync($"/api/projects/{project}/builder/preview/ticket", null, Cancellation);
        using var shared = await alice.PostAsJsonAsync(
            $"/api/projects/{project}/shares", new { email = "bob@example.com" }, Cancellation);
        using var visible = await bob.PostAsync($"/api/projects/{project}/builder/preview/ticket", null, Cancellation);

        Assert.Equal(HttpStatusCode.NotFound, hidden.StatusCode);
        Assert.Equal(HttpStatusCode.OK, visible.StatusCode);
    }

    [Fact]
    public async Task Expired_tickets_are_removed_and_valid_ones_kept()
    {
        var (_, project) = await CreateProject();
        var (old, _) = PreviewTicket.Issue(project, "alice", DateTimeOffset.UtcNow.AddHours(-2));
        var (fresh, _) = PreviewTicket.Issue(project, "alice", DateTimeOffset.UtcNow);
        using var scope = _app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        db.PreviewTickets.AddRange(old, fresh);
        await db.SaveChangesAsync(Cancellation);

        var removed = await scope.ServiceProvider.GetRequiredService<ISender>()
            .Send(new RemoveExpiredTicketsCommand(), Cancellation);

        Assert.Equal(1, removed);
        Assert.Equal(fresh.Hash, Assert.Single(db.PreviewTickets.AsNoTracking()).Hash);
    }

    [Fact]
    public void Two_tickets_never_share_a_secret()
    {
        var (_, first) = PreviewTicket.Issue(Guid.NewGuid(), "alice", Now);
        var (_, second) = PreviewTicket.Issue(Guid.NewGuid(), "alice", Now);

        Assert.NotEqual(first, second);
        Assert.Matches("^[A-Za-z0-9_-]{43}$", first);
    }

    [Fact]
    public void A_saved_version_is_ready_with_its_files()
    {
        var version = PreviewVersion.Create(Guid.NewGuid(), Commit, PreviewVersionKind.Merged, Now);

        version.Saved("p/c/screens.js", "p/c/picture.png", null);

        Assert.Equal(PreviewVersionState.Ready, version.State);
        Assert.Equal(("p/c/screens.js", "p/c/picture.png"), (version.ScreensBlob, version.PictureBlob));
        Assert.Throws<InvalidOperationException>(() => version.Fail("late"));
    }

    [Fact]
    public void A_version_still_pending_after_half_an_hour_is_overdue()
    {
        var version = PreviewVersion.Create(Guid.NewGuid(), Commit, PreviewVersionKind.Merged, Now);

        Assert.False(version.IsOverdue(Now.AddMinutes(29)));
        Assert.True(version.IsOverdue(Now.AddMinutes(31)));

        version.Fail(new string('x', 900));

        Assert.Equal(PreviewVersionState.Failed, version.State);
        Assert.Equal(PreviewVersion.MaxErrorLength, version.Error!.Length);
        Assert.False(version.IsOverdue(Now.AddHours(2)));
    }

    [Theory]
    [InlineData("../other-project/screens.js")]
    [InlineData("")]
    public void A_stored_file_stays_inside_its_folder(string path)
    {
        var version = PreviewVersion.Create(Guid.NewGuid(), Commit, PreviewVersionKind.Merged, Now);

        Assert.Throws<ArgumentException>(() => version.Saved(path, null, null));
        Assert.Equal(PreviewVersionState.Pending, version.State);
    }

    [Fact]
    public void A_version_needs_a_full_commit()
    {
        Assert.Throws<ArgumentException>(() => PreviewVersion.Create(Guid.NewGuid(), "main", PreviewVersionKind.Merged, Now));
    }

    [Fact]
    public async Task The_latest_saved_version_is_served_with_its_commit_as_etag()
    {
        var root = Directory.CreateTempSubdirectory("madar-saved-api").FullName;
        try
        {
            var store = new LocalPreviewStore(root);
            _app.PreviewStore = store;
            var app = _app;
            var alice = app.ClientFor("alice");
            using var registered = await alice.PutAsync("/api/me", null, Cancellation);
            using var created = await alice.PostAsJsonAsync(
                "/api/projects", new { name = "Rooms", description = "Book a room.", kind = "App" }, Cancellation);
            var project = (await created.Content.ReadFromJsonAsync<ProjectDto>(TestApp.Json, Cancellation))!.Id;
            await store.SaveAsync(project, Commit, "screens.js", new MemoryStream("render()"u8.ToArray()), Cancellation);
            using (var scope = app.Services.CreateScope())
            {
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                var saved = PreviewVersion.Create(project, Commit, PreviewVersionKind.Merged, DateTimeOffset.UtcNow);
                saved.Saved($"{project:N}/{Commit}/screens.js", null, null);
                db.PreviewVersions.Add(saved);
                await db.SaveChangesAsync(Cancellation);
            }

            using var screens = await alice.GetAsync($"/api/projects/{project}/builder/preview/saved", Cancellation);
            using var picture = await alice.GetAsync($"/api/projects/{project}/builder/picture", Cancellation);
            var bob = app.ClientFor("bob");
            using var hidden = await bob.GetAsync($"/api/projects/{project}/builder/preview/saved", Cancellation);
            var version = await alice.GetFromJsonAsync<PreviewVersionDto>(
                $"/api/projects/{project}/builder/preview/version", TestApp.Json, Cancellation);

            Assert.Equal("render()", await screens.Content.ReadAsStringAsync(Cancellation));
            Assert.Equal("text/plain", screens.Content.Headers.ContentType!.MediaType);
            Assert.Equal($"\"{Commit}\"", screens.Headers.ETag!.Tag);
            Assert.Equal(HttpStatusCode.NotFound, picture.StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, hidden.StatusCode);
            Assert.Equal(new SavedVersionDto(Commit, PreviewVersionState.Ready), version!.Saved);
        }
        finally
        {
            Directory.Delete(root, recursive: true);
        }
    }

    [Fact]
    public async Task A_project_with_a_saved_picture_names_it_in_the_list()
    {
        var (alice, project) = await CreateProject();
        var before = await alice.GetFromJsonAsync<List<ProjectDto>>("/api/projects", TestApp.Json, Cancellation);
        using (var scope = _app.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var version = PreviewVersion.Create(project, Commit, PreviewVersionKind.Merged, DateTimeOffset.UtcNow);
            version.Saved($"{project:N}/{Commit}/screens.js", $"{project:N}/{Commit}/picture.png", null);
            db.PreviewVersions.Add(version);
            await db.SaveChangesAsync(Cancellation);
        }

        var after = await alice.GetFromJsonAsync<List<ProjectDto>>("/api/projects", TestApp.Json, Cancellation);

        Assert.Null(Assert.Single(before!).Picture);
        Assert.Equal(Commit, Assert.Single(after!).Picture);
    }

    [Fact]
    public async Task Starting_the_whole_app_answers_unavailable_without_a_pool_and_404_when_not_shared()
    {
        var (alice, project) = await CreateProject();
        var bob = _app.ClientFor("bob");

        using var started = await alice.PostAsync(ServerUrl(project), null, Cancellation);
        using var hidden = await bob.PostAsync(ServerUrl(project), null, Cancellation);

        var server = await started.Content.ReadFromJsonAsync<PreviewServer>(TestApp.Json, Cancellation);
        Assert.Equal(PreviewServerState.Unavailable, server!.State);
        Assert.Equal(HttpStatusCode.NotFound, hidden.StatusCode);
    }

    [Fact]
    public async Task Starting_the_whole_app_is_limited_to_one_call_every_5_seconds_per_person_and_project()
    {
        var (alice, project) = await CreateProject();

        using var first = await alice.PostAsync(ServerUrl(project), null, Cancellation);
        using var second = await alice.PostAsync(ServerUrl(project), null, Cancellation);

        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        Assert.Equal(HttpStatusCode.TooManyRequests, second.StatusCode);
    }

    public void Dispose() => _app.Dispose();

    private static string ServerUrl(Guid project) => $"/api/projects/{project}/builder/preview/server";

    private sealed record TicketBody(string Ticket);

    [Fact]
    public void A_run_remembers_the_commit_the_AI_wrote_until_the_task_ends()
    {
        var run = BuildRun.Create(Guid.NewGuid(), "user-1", Now);

        run.Wrote("task/412-add-booking-form", Commit);

        Assert.Equal("task/412-add-booking-form", run.PreviewBranch);
        Assert.Equal(Commit, run.PreviewCommit);

        run.TaskEnded();

        Assert.Null(run.PreviewBranch);
        Assert.Null(run.PreviewCommit);
    }

    [Fact]
    public void Finishing_a_run_clears_the_work_in_progress()
    {
        var run = BuildRun.Create(Guid.NewGuid(), "user-1", Now);
        run.Wrote("task/412-add-booking-form", Commit);

        run.Finish(BuildStatus.Failed, "stopped", Now);

        Assert.Null(run.PreviewBranch);
        Assert.Null(run.PreviewCommit);
    }

    [Theory]
    [InlineData("0123456789ABCDEF0123456789ABCDEF01234567")]
    [InlineData("0123456789abcdef")]
    [InlineData("0123456789abcdef0123456789abcdef0123456z")]
    [InlineData("../../etc/passwd/0123456789abcdef01234567")]
    public void Only_a_full_commit_id_is_kept(string commit)
    {
        var run = BuildRun.Create(Guid.NewGuid(), "user-1", Now);

        Assert.Throws<ArgumentException>(() => run.Wrote("task/1-a", commit));
        Assert.Null(run.PreviewCommit);
    }

    [Fact]
    public void A_branch_name_has_a_limit()
    {
        var run = BuildRun.Create(Guid.NewGuid(), "user-1", Now);

        Assert.Throws<ArgumentException>(() => run.Wrote(new string('a', BuildRun.MaxBranchLength + 1), Commit));
    }

    private static string Url(Guid project) => $"/api/projects/{project}/builder/preview/version";

    private static async Task<PreviewVersionDto> Version(HttpClient client, Guid project) =>
        (await client.GetFromJsonAsync<PreviewVersionDto>(Url(project), TestApp.Json, Cancellation))!;

    // A running run with a lease far ahead, so the worker leaves it alone.
    private async Task<Guid> StartRun(Guid project, Action<BuildRun> change)
    {
        using var scope = _app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var run = BuildRun.Create(project, "alice", DateTimeOffset.UtcNow);
        run.Take(DateTimeOffset.UtcNow.AddHours(1));
        change(run);
        db.BuildRuns.Add(run);
        await db.SaveChangesAsync(Cancellation);
        return run.Id;
    }

    private async Task ChangeRun(Guid id, Action<BuildRun> change)
    {
        using var scope = _app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        change(db.BuildRuns.Single(run => run.Id == id));
        await db.SaveChangesAsync(Cancellation);
    }

    private async Task<(HttpClient Client, Guid Project)> CreateProject()
    {
        var alice = _app.ClientFor("alice");
        using var registered = await alice.PutAsync("/api/me", null, Cancellation);
        using var response = await alice.PostAsJsonAsync(
            "/api/projects", new { name = "Room booking", description = "Book a room.", kind = "App" }, Cancellation);
        return (alice, (await response.Content.ReadFromJsonAsync<ProjectDto>(TestApp.Json, Cancellation))!.Id);
    }
}
