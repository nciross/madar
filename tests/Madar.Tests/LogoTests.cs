using System.Net.Http.Json;
using Madar.Application.Projects;
using Madar.Domain.Projects;
using Xunit;

namespace Madar.Tests;

public sealed class LogoTests
{
    private static CancellationToken Cancellation => TestContext.Current.CancellationToken;

    [Fact]
    public async Task The_AI_picks_the_logo_from_the_catalogue()
    {
        var chooser = new ModelLogoChooser(new ScriptedModel().Answer("""{"logo": "truck"}"""));

        var logo = await chooser.ChooseAsync("Fleet", "Track service dates for company vehicles.", ProjectKind.App, Cancellation);

        Assert.Equal("truck", logo);
    }

    [Theory]
    [InlineData("""{"logo": "<svg onload=alert(1)>"}""")]
    [InlineData("""{"logo": "unicorn"}""")]
    [InlineData("""["box"]""")]
    [InlineData("not json")]
    public async Task An_answer_outside_the_catalogue_falls_back_to_the_words(string answer)
    {
        var chooser = new ModelLogoChooser(new ScriptedModel().Answer(answer));

        var logo = await chooser.ChooseAsync("Inventaire", "Application de gestion des inventaires.", ProjectKind.App, Cancellation);

        Assert.Equal("box", logo);
    }

    [Fact]
    public async Task Without_the_AI_the_words_choose()
    {
        var chooser = new ModelLogoChooser(new ScriptedModel());

        var logo = await chooser.ChooseAsync("Visitor badges", "Register visitors at reception.", ProjectKind.App, Cancellation);

        Assert.Equal("badge", logo);
    }

    [Theory]
    [InlineData("Leave planner", "Plan and approve team leave.", ProjectKind.App, "sun")]
    [InlineData("Inventaire", "application de gestion des inventaire", ProjectKind.App, "box")]
    [InlineData("Facturas", "Revisar las facturas de proveedores.", ProjectKind.Agent, "receipt")]
    [InlineData("Réservation", "Réserver la salle de formation et voir qui vient.", ProjectKind.App, "calendar")]
    [InlineData("aaa", "tes", ProjectKind.Agent, "robot")]
    [InlineData("aaa", "tes", ProjectKind.App, "spark")]
    public void The_words_suggest_a_logo(string name, string description, ProjectKind kind, string expected) =>
        Assert.Equal(expected, LogoGuess.From(name, description, kind));

    [Fact]
    public void Every_guess_is_in_the_catalogue() =>
        Assert.All(
            ["calendar sun notes document receipt box truck car badge people chat chart checklist shield wrench",
             "cap cart mail pin clock star bulb heart book building bell search"],
            words => Assert.All(words.Split(' '), word => Assert.True(ProjectLogo.IsKnown(word), word)));

    [Fact]
    public void A_project_refuses_an_unknown_logo()
    {
        var project = Project.Create("p", "P", "D", ProjectKind.App, "owner", DateTimeOffset.UnixEpoch);

        Assert.Throws<ArgumentException>(() => project.ChooseLogo("<svg/>"));
    }

    [Fact]
    public async Task A_new_project_comes_with_its_logo()
    {
        using var app = new TestApp();
        var client = app.ClientFor("alice");
        using var me = await client.PutAsync("/api/me", null, Cancellation);

        using var created = await client.PostAsJsonAsync(
            "/api/projects", new { name = "Leave planner", description = "Plan leave.", kind = "App" }, Cancellation);
        var project = await created.Content.ReadFromJsonAsync<ProjectDto>(TestApp.Json, Cancellation);

        Assert.Equal("sun", project!.Logo);
    }
}
