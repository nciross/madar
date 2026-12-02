namespace Madar.Api.Security;

internal static class Policies
{
    public const string Admin = nameof(Admin);

    /// <summary>App role assigned in Microsoft Entra ID.</summary>
    public const string AdminRole = "Madar.Admin";
}
