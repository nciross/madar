using System.Net;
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
        Assert.Contains("connect-src 'none'", policy, StringComparison.Ordinal);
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

    public void Dispose() => _host.Dispose();

    private async Task<string> Ticket(string userId, DateTimeOffset issuedAt)
    {
        using var scope = _host.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var project = Project.Create("rooms", "Rooms", "Book a room.", ProjectKind.App, "alice", DateTimeOffset.UtcNow);
        db.Projects.Add(project);
        var (ticket, secret) = PreviewTicket.Issue(project.Id, userId, issuedAt);
        db.PreviewTickets.Add(ticket);
        await db.SaveChangesAsync(Cancellation);
        return secret;
    }

    private sealed class PreviewHostApp : WebApplicationFactory<Program>
    {
        private readonly string _database = Guid.NewGuid().ToString();
        private readonly string _files = Directory.CreateTempSubdirectory("madar-preview-host").FullName;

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
}
