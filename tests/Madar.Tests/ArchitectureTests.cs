using Madar.Application.Common;
using Madar.Domain.Administration;
using Madar.Infrastructure.Persistence;
using NetArchTest.Rules;
using Xunit;

namespace Madar.Tests;

public class ArchitectureTests
{
    [Fact]
    public void Domain_depends_on_no_other_layer() =>
        AssertNoDependency(typeof(PlatformSettings), "Madar.Application", "Madar.Infrastructure", "Madar.Api", "Microsoft.EntityFrameworkCore");

    [Fact]
    public void Application_does_not_depend_on_outer_layers() =>
        AssertNoDependency(typeof(IAppDbContext), "Madar.Infrastructure", "Madar.Api", "Npgsql");

    [Fact]
    public void Infrastructure_does_not_depend_on_the_api() =>
        AssertNoDependency(typeof(AppDbContext), "Madar.Api");

    private static void AssertNoDependency(Type layer, params string[] forbidden)
    {
        var result = Types.InAssembly(layer.Assembly).ShouldNot().HaveDependencyOnAny(forbidden).GetResult();
        Assert.True(result.IsSuccessful, string.Join(", ", result.FailingTypeNames ?? []));
    }
}
