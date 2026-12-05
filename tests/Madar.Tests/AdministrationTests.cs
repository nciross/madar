using System.Net;
using System.Net.Http.Json;
using Madar.Application.Administration;
using Madar.Application.Previews;
using Madar.Domain.Previews;
using Madar.Domain.Projects;
using Madar.Infrastructure.Persistence;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Madar.Tests;

public sealed class AdministrationTests : IDisposable
{
    private const string Url = "/api/admin/settings";
    private const string Subscription = "11111111-1111-1111-1111-111111111111";

    private readonly TestApp _app = new();

    private static CancellationToken Cancellation => TestContext.Current.CancellationToken;

    private HttpClient Admin => _app.ClientFor("admin", "Madar.Admin");

    [Theory]
    [InlineData(null)]
    [InlineData("Madar.Reader")]
    public async Task Only_admins_can_read_or_change_settings(string? role)
    {
        var employee = _app.ClientFor("employee", role is null ? [] : [role]);

        using var read = await employee.GetAsync(Url, Cancellation);
        using var write = await employee.PutAsJsonAsync(Url, Settings("contoso"), Cancellation);

        Assert.Equal(HttpStatusCode.Forbidden, read.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, write.StatusCode);
        Assert.Empty(await Saved());
    }

    [Fact]
    public async Task Every_change_is_kept_with_its_author_newest_first()
    {
        using var first = await Admin.PutAsJsonAsync(Url, Settings("contoso"), Cancellation);
        using var second = await _app.ClientFor("other-admin", "Madar.Admin")
            .PutAsJsonAsync(Url, Settings("fabrikam"), Cancellation);

        var saved = await Saved();

        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        Assert.Equal(HttpStatusCode.OK, second.StatusCode);
        Assert.Equal(["fabrikam", "contoso"], saved.Select(settings => settings.DevOpsOrganization));
        Assert.Equal(["other-admin", "admin"], saved.Select(settings => settings.ChangedBy));
    }

    [Theory]
    [InlineData("")]
    [InlineData("-contoso")]
    [InlineData("contoso/../evil")]
    [InlineData("https://dev.azure.com/contoso")]
    [InlineData("contoso\n")]
    public async Task Unsafe_organization_names_are_rejected(string organization)
    {
        using var response = await Admin.PutAsJsonAsync(Url, Settings(organization), Cancellation);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Empty(await Saved());
    }

    [Theory]
    [InlineData("https://name.openai.azure.com", "gpt", HttpStatusCode.OK)]
    [InlineData("", "", HttpStatusCode.OK)]
    [InlineData("http://name.openai.azure.com", "gpt", HttpStatusCode.BadRequest)]
    [InlineData("https://evil.example/.openai.azure.com", "gpt", HttpStatusCode.BadRequest)]
    [InlineData("https://name.openai.azure.com.evil.example", "gpt", HttpStatusCode.BadRequest)]
    [InlineData("https://user@name.openai.azure.com", "gpt", HttpStatusCode.BadRequest)]
    [InlineData("https://name.openai.azure.com", "", HttpStatusCode.BadRequest)]
    public async Task The_ai_connection_must_be_an_azure_resource(string endpoint, string deployment, HttpStatusCode expected)
    {
        using var response = await Admin.PutAsJsonAsync(
            Url,
            new { azureSubscriptionId = Subscription, devOpsOrganization = "contoso", aiEndpoint = endpoint, aiDeployment = deployment },
            Cancellation);

        Assert.Equal(expected, response.StatusCode);
    }

    [Fact]
    public async Task An_empty_subscription_is_rejected()
    {
        using var response = await Admin.PutAsJsonAsync(
            Url, new { azureSubscriptionId = Guid.Empty, devOpsOrganization = "contoso" }, Cancellation);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("Madar.Reader")]
    public async Task Only_admins_see_how_previews_use_the_sandboxes(string? role)
    {
        using var response = await _app.ClientFor("employee", role is null ? [] : [role])
            .GetAsync("/api/admin/previews", Cancellation);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Admins_see_running_and_waiting_previews_and_the_pool_size()
    {
        using (var scope = _app.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var now = DateTimeOffset.UtcNow;
            foreach (var state in new[] { "Ready", "Starting", "Waiting", "Released", "Failed" })
            {
                var project = Project.Create("p" + state.ToLowerInvariant(), state, "A test project.", ProjectKind.App, "alice", now);
                var session = PreviewSession.Start(project.Id, new string('a', 40), now);
                switch (state)
                {
                    case "Ready": session.Ready(); break;
                    case "Waiting": session.Wait(); break;
                    case "Released": session.Release(); break;
                    case "Failed": session.Fail("It stopped."); break;
                }

                db.Projects.Add(project);
                db.PreviewSessions.Add(session);
            }

            await db.SaveChangesAsync(Cancellation);
        }

        var capacity = await Admin.GetFromJsonAsync<PreviewCapacityDto>("/api/admin/previews", TestApp.Json, Cancellation);

        // Without a configured pool (as in tests), the counts still come from Madar's records.
        Assert.Equal(new PreviewCapacityDto(false, 2, 1, 0, 0, 15), capacity);
    }

    public void Dispose() => _app.Dispose();

    private static object Settings(string organization) =>
        new { azureSubscriptionId = Subscription, devOpsOrganization = organization };

    private async Task<List<PlatformSettingsDto>> Saved() =>
        (await Admin.GetFromJsonAsync<List<PlatformSettingsDto>>(Url, Cancellation))!;
}
