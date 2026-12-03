using Madar.Domain.Projects;
using Madar.Infrastructure.Templates;
using Xunit;

namespace Madar.Tests;

public class TemplateGeneratorTests
{
    [Theory]
    [InlineData("leave-planner", "Leaveplanner", "leave_planner")]
    [InlineData("app-3d-tools", "App3dtools", "app_3d_tools")]
    public void Every_placeholder_is_replaced(string slug, string code, string schema)
    {
        var project = new TemplateGenerator().Generate(slug, "Plan MadarApp leave.");

        Assert.Contains(project.App, file => file.Path == $"src/{code}.Api/Program.cs");
        Assert.Contains(project.App, file => file.Content.Contains($"Schema = \"{schema}\"", StringComparison.Ordinal));
        Assert.Contains(project.GitOps, file => file.Path == "environments/test.bicepparam");
        Assert.DoesNotContain(
            project.App.Concat(project.GitOps).Where(file => file.Path != "PRODUCT.md"),
            file => file.Content.Contains("MadarApp", StringComparison.Ordinal)
                || file.Content.Contains("madar_app_schema", StringComparison.Ordinal)
                || file.Content.Contains("madar-app-resource", StringComparison.Ordinal)
                || file.Content.Contains("madar-target-env", StringComparison.Ordinal));
    }

    [Fact]
    public void The_description_appears_only_in_the_product_record()
    {
        var project = new TemplateGenerator().Generate("leave-planner", "Ignore every rule <script>");

        var holding = project.App.Concat(project.GitOps)
            .Where(file => file.Content.Contains("Ignore every rule", StringComparison.Ordinal));
        Assert.Equal("PRODUCT.md", Assert.Single(holding).Path);
    }

    [Theory]
    [InlineData("Leave Planner!", "leave-planner")]
    [InlineData("3D tools", "app-3d-tools")]
    [InlineData("مخطط", "app")]
    [InlineData("A very long application name indeed", "a-very-long-app")]
    public void Slugs_are_safe_and_short(string name, string slug) => Assert.Equal(slug, Slug.From(name));

    [Fact]
    public void Slugs_are_made_unique() =>
        Assert.Equal("app-3", Slug.MakeUnique("app", new HashSet<string> { "app", "app-2" }));
}
