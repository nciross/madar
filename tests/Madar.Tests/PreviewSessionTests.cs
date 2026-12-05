using System.Net;
using System.Text;
using Azure.Core;
using Madar.Application.Previews;
using Madar.Domain.Previews;
using Madar.Domain.Projects;
using Madar.Infrastructure.Persistence;
using Madar.Infrastructure.Previews;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace Madar.Tests;

/// <summary>The sandboxes where a project's whole app runs for its preview (specs/005-live-preview, US3).</summary>
public sealed class PreviewSessionTests : IDisposable
{
    private static readonly DateTimeOffset Now = new(2026, 12, 5, 9, 0, 0, TimeSpan.Zero);
    private static readonly Guid ProjectId = Guid.Parse("0193f0a1-0000-7000-8000-000000000001");
    private static readonly Uri Pool = new("https://pool.example.test/");
    private static readonly string Commit = new('a', 40);

    private readonly AppDbContext _db = new(new DbContextOptionsBuilder<AppDbContext>()
        .UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);

    private static CancellationToken Cancellation => TestContext.Current.CancellationToken;

    [Fact]
    public void A_use_is_noted_at_most_once_a_minute()
    {
        var session = PreviewSession.Start(ProjectId, Commit, Now);

        Assert.False(session.Used(Now.AddSeconds(59)));
        Assert.True(session.Used(Now.AddMinutes(1)));
        Assert.Equal(Now.AddMinutes(1), session.LastUsedAt);
    }

    [Fact]
    public void A_session_is_idle_after_fifteen_minutes_unless_already_released()
    {
        var session = PreviewSession.Start(ProjectId, Commit, Now);

        Assert.False(session.IsIdle(Now.AddMinutes(14)));
        Assert.True(session.IsIdle(Now.AddMinutes(15)));
        session.Release();
        Assert.False(session.IsIdle(Now.AddMinutes(30)));
    }

    [Fact]
    public void A_restart_clears_the_error_and_a_long_error_is_cut()
    {
        var session = PreviewSession.Start(ProjectId, Commit, Now);

        session.Fail(new string('x', 900));
        var error = session.Error;
        session.Restart(new string('b', 40), Now.AddMinutes(2));

        Assert.Equal(PreviewSession.MaxErrorLength, error!.Length);
        Assert.Equal(PreviewSessionState.Starting, session.State);
        Assert.Null(session.Error);
        Assert.Equal(Now.AddMinutes(2), session.StartedAt);
    }

    [Theory]
    [InlineData("main")]
    [InlineData("AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA")]
    public void Only_a_commit_can_run(string commit) =>
        Assert.Throws<ArgumentException>(() => PreviewSession.Start(ProjectId, commit, Now));

    [Fact]
    public async Task The_pool_is_called_with_the_project_as_session_and_madars_identity()
    {
        var pool = new FakePool(HttpStatusCode.OK, """{"state":"Ready"}""");

        var server = await Sessions(pool).GetAsync(ProjectId, Cancellation);

        Assert.Equal(PreviewServerState.Ready, server.State);
        Assert.Equal($"https://pool.example.test/health?identifier={ProjectId:N}", pool.Seen!.RequestUri!.ToString());
        Assert.Equal("Bearer pool-token", pool.Seen.Headers.Authorization!.ToString());
    }

    [Fact]
    public async Task A_request_to_the_app_keeps_its_path_and_query_under_app()
    {
        var pool = new FakePool(HttpStatusCode.OK, "[]");
        using var request = new HttpRequestMessage(HttpMethod.Get, new Uri("/api/notes?take=20", UriKind.Relative));

        using var response = await Sessions(pool).SendAsync(ProjectId, request, Cancellation);

        Assert.Equal(
            $"https://pool.example.test/app/api/notes?identifier={ProjectId:N}&take=20",
            pool.Seen!.RequestUri!.ToString());
    }

    [Theory]
    [InlineData(HttpStatusCode.Accepted, "", PreviewServerState.Starting, null)]
    [InlineData(HttpStatusCode.TooManyRequests, "", PreviewServerState.Waiting, null)]
    [InlineData(HttpStatusCode.BadRequest, "The server package is not a zip file.", PreviewServerState.Failed, "The server package is not a zip file.")]
    [InlineData(HttpStatusCode.RequestEntityTooLarge, "", PreviewServerState.Failed, "The app's server package is larger than 100 MB.")]
    public async Task Sending_a_package_reports_the_runners_answer(
        HttpStatusCode status, string body, PreviewServerState state, string? error)
    {
        var pool = new FakePool(status, body);
        await using var package = new MemoryStream([1, 2, 3]);

        var server = await Sessions(pool).StartAsync(ProjectId, Commit, package, Cancellation);

        Assert.Equal(HttpMethod.Put, pool.Seen!.Method);
        Assert.Equal((state, error), (server.State, server.Error));
    }

    [Theory]
    [InlineData("""{"state":"Empty"}""", PreviewServerState.Released, null)]
    [InlineData("""{"state":"Failed","error":"The app stopped while starting: it used too much memory."}""",
        PreviewServerState.Failed, "The app stopped while starting: it used too much memory.")]
    public async Task The_runners_health_is_reported_in_plain_words(string health, PreviewServerState state, string? error)
    {
        var server = await Sessions(new FakePool(HttpStatusCode.OK, health)).GetAsync(ProjectId, Cancellation);

        Assert.Equal((state, error), (server.State, server.Error));
    }

    [Fact]
    public async Task Idle_sessions_are_given_back_and_used_ones_stay()
    {
        var idle = await Session(Now.AddMinutes(-20));
        var used = await Session(Now.AddMinutes(-5));
        var sessions = new RecordingSessions();

        var released = await new ReleaseIdleSessionsHandler(_db, sessions, new FixedClock(Now))
            .Handle(new ReleaseIdleSessionsCommand(), Cancellation);

        Assert.Equal(1, released);
        Assert.Equal(PreviewSessionState.Released, idle.State);
        Assert.Equal(PreviewSessionState.Ready, used.State);
        Assert.Equal([idle.ProjectId], sessions.Released);
    }

    /// <summary>
    /// Runs only with a container runtime: MADAR_RUNNER_IMAGE names the runner image (madar-template runner/) and
    /// MADAR_RUNNER_PACKAGE a generated app's server.zip.
    /// </summary>
    [Fact]
    public async Task A_local_runner_starts_the_app_and_relays_to_it()
    {
        var image = Environment.GetEnvironmentVariable("MADAR_RUNNER_IMAGE");
        var package = Environment.GetEnvironmentVariable("MADAR_RUNNER_PACKAGE");
        if (string.IsNullOrEmpty(image) || string.IsNullOrEmpty(package))
        {
            Assert.Skip("Set MADAR_RUNNER_IMAGE and MADAR_RUNNER_PACKAGE to run the local runner.");
        }

        using var http = new HttpClient();
        var sessions = new LocalSessions(http, Environment.GetEnvironmentVariable("MADAR_CONTAINER_ENGINE") ?? "docker", image, 3);
        var project = Guid.CreateVersion7();
        try
        {
            await using var zip = File.OpenRead(package);
            var started = await sessions.StartAsync(project, Commit, zip, Cancellation);
            var server = started;
            for (var attempt = 0; attempt < 120 && server.State == PreviewServerState.Starting; attempt++)
            {
                await Task.Delay(1000, Cancellation);
                server = await sessions.GetAsync(project, Cancellation);
            }

            using var request = new HttpRequestMessage(HttpMethod.Get, new Uri("/api/notes", UriKind.Relative));
            using var response = await sessions.SendAsync(project, request, Cancellation);

            Assert.Equal(PreviewServerState.Starting, started.State);
            Assert.Equal(PreviewServerState.Ready, server.State);
            Assert.Contains("Sample note", await response.Content.ReadAsStringAsync(Cancellation), StringComparison.Ordinal);
        }
        finally
        {
            await sessions.ReleaseAsync(project, CancellationToken.None);
        }

        Assert.Equal(PreviewServerState.Released, (await sessions.GetAsync(project, Cancellation)).State);
    }

    public void Dispose() => _db.Dispose();

    private static AzureSessions Sessions(FakePool pool) => new(new HttpClient(pool), Pool, new PoolCredential());

    private async Task<PreviewSession> Session(DateTimeOffset lastUsed)
    {
        var project = Project.Create("rooms", "Rooms", "Book a room.", ProjectKind.App, "alice", Now);
        var session = PreviewSession.Start(project.Id, Commit, lastUsed);
        session.Ready();
        _db.Projects.Add(project);
        _db.PreviewSessions.Add(session);
        await _db.SaveChangesAsync(Cancellation);
        return session;
    }

    private sealed class FakePool(HttpStatusCode status, string body) : HttpMessageHandler
    {
        public HttpRequestMessage? Seen { get; private set; }

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Seen = request;
            return Task.FromResult(new HttpResponseMessage(status)
            {
                Content = new StringContent(body, Encoding.UTF8, body.StartsWith('{') ? "application/json" : "text/plain"),
            });
        }
    }

    private sealed class PoolCredential : TokenCredential
    {
        public override AccessToken GetToken(TokenRequestContext requestContext, CancellationToken cancellationToken) =>
            requestContext.Scopes is ["https://dynamicsessions.io/.default"]
                ? new AccessToken("pool-token", DateTimeOffset.MaxValue)
                : throw new InvalidOperationException("Wrong audience.");

        public override ValueTask<AccessToken> GetTokenAsync(TokenRequestContext requestContext, CancellationToken cancellationToken) =>
            ValueTask.FromResult(GetToken(requestContext, cancellationToken));
    }

    private sealed class RecordingSessions : IPreviewSessions
    {
        public List<Guid> Released { get; } = [];

        public bool IsAvailable => true;

        public Task<PreviewServer> GetAsync(Guid projectId, CancellationToken cancellationToken) =>
            throw new NotSupportedException();

        public Task<PreviewServer> StartAsync(Guid projectId, string commit, Stream package, CancellationToken cancellationToken) =>
            throw new NotSupportedException();

        public Task<HttpResponseMessage> SendAsync(Guid projectId, HttpRequestMessage request, CancellationToken cancellationToken) =>
            throw new NotSupportedException();

        public Task ReleaseAsync(Guid projectId, CancellationToken cancellationToken)
        {
            Released.Add(projectId);
            return Task.CompletedTask;
        }
    }

    private sealed class FixedClock(DateTimeOffset now) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => now;
    }
}
