using System.Net;
using Madar.Infrastructure;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Madar.Tests;

public class SecurityTests
{
    private static readonly string[] AnonymousRoutes = ["/health", "/alive", "/api/config", "{*path:nonfile}"];

    [Theory]
    [InlineData("GET")]
    [InlineData("PUT")]
    public async Task Administration_requires_sign_in(string method)
    {
        await using var app = new TestApp();
        using var request = new HttpRequestMessage(new HttpMethod(method), "/api/admin/settings");

        using var response = await app.CreateClient().SendAsync(request, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Tokens_signed_by_another_key_are_rejected()
    {
        await using var app = new TestApp();
        using var response = await app.ClientWithWrongKey().GetAsync("/api/admin/settings", TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Tokens_for_another_application_are_rejected()
    {
        await using var app = new TestApp();
        using var response = await app.ClientWithWrongAudience().GetAsync("/api/admin/settings", TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Only_listed_routes_are_anonymous()
    {
        await using var app = new TestApp();

        var anonymous = app.Services.GetRequiredService<EndpointDataSource>().Endpoints
            .OfType<RouteEndpoint>()
            .Where(endpoint => endpoint.Metadata.GetMetadata<IAllowAnonymous>() is not null)
            .Select(endpoint => endpoint.RoutePattern.RawText);

        Assert.Equal(AnonymousRoutes.Order(), anonymous.Order());
    }

    [Fact]
    public async Task Responses_carry_security_headers()
    {
        await using var app = new TestApp();

        using var response = await app.CreateClient().GetAsync("/api/config", TestContext.Current.CancellationToken);

        Assert.Equal("nosniff", response.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.Contains("frame-ancestors 'none'", response.Headers.GetValues("Content-Security-Policy").Single(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task Without_a_preview_host_the_preview_frame_is_sandboxed_on_Madar()
    {
        await using var app = new TestApp();
        var client = app.CreateClient();

        using var config = await client.GetAsync("/api/config", TestContext.Current.CancellationToken);
        using var frame = await client.GetAsync("/preview/index.html", TestContext.Current.CancellationToken);

        Assert.Contains("frame-src 'self' https://login.microsoftonline.com", Policy(config), StringComparison.Ordinal);
        Assert.Contains("\"previewOrigin\":null", await config.Content.ReadAsStringAsync(TestContext.Current.CancellationToken), StringComparison.Ordinal);
        Assert.StartsWith("sandbox allow-scripts allow-forms;", Policy(frame), StringComparison.Ordinal);
        Assert.Contains("connect-src 'none'", Policy(frame), StringComparison.Ordinal);
    }

    [Fact]
    public async Task With_a_preview_host_Madar_frames_only_it_and_serves_no_preview_itself()
    {
        await using var app = new TestApp();
        var client = app.WithWebHostBuilder(host => host.UseSetting("Preview:HostOrigin", "https://preview.example.com"))
            .CreateClient();

        using var config = await client.GetAsync("/api/config", TestContext.Current.CancellationToken);
        using var frame = await client.GetAsync("/preview/index.html", TestContext.Current.CancellationToken);

        Assert.Contains("frame-src https://preview.example.com https://login.microsoftonline.com;", Policy(config), StringComparison.Ordinal);
        Assert.Contains("\"previewOrigin\":\"https://preview.example.com\"", await config.Content.ReadAsStringAsync(TestContext.Current.CancellationToken), StringComparison.Ordinal);
        Assert.Equal(HttpStatusCode.NotFound, frame.StatusCode);
    }

    [Theory]
    [InlineData("http://preview.example.com")]
    [InlineData("https://preview.example.com/path")]
    [InlineData("javascript:alert(1)")]
    [InlineData("*")]
    public async Task A_preview_host_that_is_not_a_safe_origin_is_ignored(string origin)
    {
        await using var app = new TestApp();
        var client = app.WithWebHostBuilder(host => host.UseSetting("Preview:HostOrigin", origin)).CreateClient();

        using var config = await client.GetAsync("/api/config", TestContext.Current.CancellationToken);

        Assert.Contains("frame-src 'self' https://login.microsoftonline.com", Policy(config), StringComparison.Ordinal);
    }

    private static string Policy(HttpResponseMessage response) =>
        response.Headers.GetValues("Content-Security-Policy").Single();

    [Fact]
    public async Task Startup_fails_outside_development_without_key_vault()
    {
        await using var app = new WebApplicationFactory<Program>()
            .WithWebHostBuilder(host => host.UseEnvironment("Production"));

        var exception = Assert.ThrowsAny<Exception>(app.CreateClient);

        Assert.Contains("KeyVault:Uri", exception.Message, StringComparison.Ordinal);
    }

    [Fact]
    public void A_database_password_is_refused_outside_development()
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection([new("ConnectionStrings:appdb", "Host=db;Username=app;Password=secret")])
            .Build();

        Assert.Throws<InvalidOperationException>(() =>
            new ServiceCollection().AddInfrastructure(configuration, allowDatabasePassword: false));
    }
}
