using System.Net;
using System.Net.Http.Headers;
using System.Text;
using Madar.Application.Previews;
using Madar.Domain.Previews;
using Madar.Domain.Projects;
using Madar.Infrastructure.Persistence;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Madar.Tests;

/// <summary>The preview's own web address: the frame for a valid ticket, and nothing else for anyone.</summary>
public sealed class PreviewHostTests : IDisposable
{
    private readonly PreviewHostApp _host = new();

    private static CancellationToken Cancellation => TestContext.Current.CancellationToken;

    [Fact]
    public async Task A_valid_ticket_opens_the_frame_and_its_script_with_a_strict_policy()
    {
        var secret = await Ticket("alice", DateTimeOffset.UtcNow);
        var client = _host.CreateClient();

        using var page = await client.GetAsync($"/p/{secret}/", Cancellation);
        using var script = await client.GetAsync($"/p/{secret}/frame.js", Cancellation);

        Assert.Equal(HttpStatusCode.OK, page.StatusCode);
        Assert.Contains("<div id=\"root\">", await page.Content.ReadAsStringAsync(Cancellation), StringComparison.Ordinal);
        Assert.Equal(HttpStatusCode.OK, script.StatusCode);
        var policy = string.Join(";", page.Headers.GetValues("Content-Security-Policy"));
        Assert.StartsWith("sandbox allow-scripts allow-forms;", policy, StringComparison.Ordinal);
        Assert.Contains("connect-src 'self';", policy, StringComparison.Ordinal);
        Assert.Contains("frame-ancestors https://madar.example.com;", policy, StringComparison.Ordinal);
        Assert.DoesNotContain("allow-same-origin", policy, StringComparison.Ordinal);
        Assert.Equal("no-referrer", Assert.Single(page.Headers.GetValues("Referrer-Policy")));
    }

    [Theory]
    [InlineData("/")]
    [InlineData("/index.html")]
    [InlineData("/api/projects")]
    [InlineData("/api/config")]
    [InlineData("/preview/index.html")]
    [InlineData("/p/not-a-ticket/")]
    [InlineData("/p/not-a-ticket/frame.js")]
    public async Task Without_a_valid_ticket_everything_is_not_found(string path)
    {
        using var response = await _host.CreateClient().GetAsync(path, Cancellation);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task A_valid_ticket_opens_no_other_file()
    {
        var secret = await Ticket("alice", DateTimeOffset.UtcNow);

        using var response = await _host.CreateClient().GetAsync($"/p/{secret}/secrets.json", Cancellation);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task An_expired_ticket_opens_nothing()
    {
        var secret = await Ticket("alice", DateTimeOffset.UtcNow.AddHours(-1));

        using var response = await _host.CreateClient().GetAsync($"/p/{secret}/", Cancellation);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task A_ticket_of_someone_who_no_longer_sees_the_project_opens_nothing()
    {
        // Bob had a ticket while the project was shared with him; it is not shared any more.
        var secret = await Ticket("bob", DateTimeOffset.UtcNow);

        using var response = await _host.CreateClient().GetAsync($"/p/{secret}/", Cancellation);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task The_frames_calls_reach_the_projects_app_with_nothing_of_the_caller()
    {
        var (secret, project) = await TicketAndProject("alice", DateTimeOffset.UtcNow);
        using var request = new HttpRequestMessage(HttpMethod.Post, $"/p/{secret}/api/notes?take=2")
        {
            Content = new StringContent("""{"text":"Hi"}""", Encoding.UTF8, "application/json"),
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", "madar-token");
        request.Headers.Add("Cookie", "session=madar");
        request.Headers.Accept.ParseAdd("application/json");

        using var response = await _host.CreateClient().SendAsync(request, Cancellation);

        var seen = Assert.Single(_host.Sandbox.Seen);
        Assert.Equal((project, "POST", "/api/notes?take=2", """{"text":"Hi"}"""), (seen.Project, seen.Method, seen.Address, seen.Body));
        Assert.Equal(["Accept"], seen.Headers);
        Assert.Equal("application/json; charset=utf-8", seen.ContentType);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal("""{"id":1}""", await response.Content.ReadAsStringAsync(Cancellation));
        Assert.Equal("*", Assert.Single(response.Headers.GetValues("Access-Control-Allow-Origin")));
    }

    [Theory]
    [InlineData("/api/%2e%2e/package")]
    [InlineData("/api/..%2fhealth")]
    [InlineData("/api/a%5c..%5chealth")]
    public async Task A_call_cannot_leave_the_apps_api(string path)
    {
        var (secret, _) = await TicketAndProject("alice", DateTimeOffset.UtcNow);

        using var response = await _host.CreateClient().GetAsync($"/p/{secret}{path}", Cancellation);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Empty(_host.Sandbox.Seen);
    }

    [Fact]
    public async Task Without_a_valid_ticket_nothing_reaches_any_app()
    {
        await TicketAndProject("alice", DateTimeOffset.UtcNow);

        using var response = await _host.CreateClient().GetAsync("/p/not-a-ticket/api/notes", Cancellation);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Empty(_host.Sandbox.Seen);
    }

    [Fact]
    public async Task A_request_over_5_MB_is_refused_before_the_app()
    {
        var (secret, _) = await TicketAndProject("alice", DateTimeOffset.UtcNow);

        using var response = await _host.CreateClient().PostAsync(
            $"/p/{secret}/api/files", new ByteArrayContent(new byte[5 * 1024 * 1024 + 1]), Cancellation);

        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, response.StatusCode);
        Assert.Empty(_host.Sandbox.Seen);
    }

    [Fact]
    public async Task A_preflight_names_only_the_two_forwarded_headers()
    {
        var (secret, _) = await TicketAndProject("alice", DateTimeOffset.UtcNow);
        using var request = new HttpRequestMessage(HttpMethod.Options, $"/p/{secret}/api/notes");

        using var response = await _host.CreateClient().SendAsync(request, Cancellation);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal("content-type, accept", Assert.Single(response.Headers.GetValues("Access-Control-Allow-Headers")));
        Assert.Empty(_host.Sandbox.Seen);
    }

    [Fact]
    public async Task A_relayed_call_counts_as_a_use_of_the_preview()
    {
        var (secret, project) = await TicketAndProject("alice", DateTimeOffset.UtcNow);
        var lastUse = DateTimeOffset.UtcNow.AddMinutes(-10);
        using (var scope = _host.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.PreviewSessions.Add(PreviewSession.Start(project, new string('a', 40), lastUse));
            await db.SaveChangesAsync(Cancellation);
        }

        using var response = await _host.CreateClient().GetAsync($"/p/{secret}/api/notes", Cancellation);

        using var check = _host.Services.CreateScope();
        var session = await check.ServiceProvider.GetRequiredService<AppDbContext>().PreviewSessions
            .AsNoTracking().SingleAsync(Cancellation);
        Assert.True(session.LastUsedAt > lastUse);
    }

    public void Dispose() => _host.Dispose();

    private async Task<string> Ticket(string userId, DateTimeOffset issuedAt) =>
        (await TicketAndProject(userId, issuedAt)).Secret;

    private async Task<(string Secret, Guid Project)> TicketAndProject(string userId, DateTimeOffset issuedAt)
    {
        using var scope = _host.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var project = Project.Create("rooms", "Rooms", "Book a room.", ProjectKind.App, "alice", DateTimeOffset.UtcNow);
        db.Projects.Add(project);
        var (ticket, secret) = PreviewTicket.Issue(project.Id, userId, issuedAt);
        db.PreviewTickets.Add(ticket);
        await db.SaveChangesAsync(Cancellation);
        return (secret, project.Id);
    }

    private sealed class PreviewHostApp : WebApplicationFactory<Program>
    {
        private readonly string _database = Guid.NewGuid().ToString();
        private readonly string _files = Directory.CreateTempSubdirectory("madar-preview-host").FullName;

        public RecordingSandbox Sandbox { get; } = new();

        public PreviewHostApp()
        {
            File.WriteAllText(Path.Combine(_files, "index.html"), "<!doctype html><div id=\"root\"></div><script src=\"frame.js\"></script>");
            File.WriteAllText(Path.Combine(_files, "frame.js"), "// frame");
            File.WriteAllText(Path.Combine(_files, "secrets.json"), "{}");
        }

        protected override void ConfigureWebHost(IWebHostBuilder builder) => builder
            .UseEnvironment("Development")
            .UseSetting("Mode", "preview-host")
            .UseSetting("PreviewHost:MadarOrigin", "https://madar.example.com")
            .UseSetting("PreviewHost:Files", _files)
            .UseSetting("ConnectionStrings:appdb", "Host=unused")
            .ConfigureServices(services =>
            {
                services.RemoveAllOptions();
                services.AddDbContext<AppDbContext>(options => options.UseInMemoryDatabase(_database));
                services.AddSingleton<IPreviewSessions>(Sandbox);
            });

        protected override void Dispose(bool disposing)
        {
            base.Dispose(disposing);
            if (Directory.Exists(_files))
            {
                Directory.Delete(_files, recursive: true);
            }
        }
    }

    /// <summary>A sandbox whose app answers 201 with {"id":1}, and records what reached it.</summary>
    internal sealed class RecordingSandbox : IPreviewSessions
    {
        public List<(Guid Project, string Method, string Address, string Body, string? ContentType, string[] Headers)> Seen { get; } = [];

        public bool IsAvailable => true;

        public Task<PreviewServer> GetAsync(Guid projectId, CancellationToken cancellationToken) =>
            throw new NotSupportedException();

        public Task<PreviewServer> StartAsync(Guid projectId, string commit, Stream package, CancellationToken cancellationToken) =>
            throw new NotSupportedException();

        public async Task<HttpResponseMessage> SendAsync(Guid projectId, HttpRequestMessage request, CancellationToken cancellationToken)
        {
            var body = request.Content is null ? "" : await request.Content.ReadAsStringAsync(cancellationToken);
            Seen.Add((projectId, request.Method.Method, request.RequestUri!.OriginalString, body,
                request.Content?.Headers.ContentType?.ToString(), request.Headers.Select(header => header.Key).ToArray()));
            return new HttpResponseMessage(HttpStatusCode.Created)
            {
                Content = new StringContent("""{"id":1}""", Encoding.UTF8, "application/json"),
            };
        }

        public Task ReleaseAsync(Guid projectId, CancellationToken cancellationToken) => Task.CompletedTask;
    }
}
