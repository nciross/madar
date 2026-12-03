using System.Security.Claims;
using Madar.Application.Common;
using Microsoft.Identity.Web;

namespace Madar.Api.Security;

internal sealed class HttpCurrentUser(IHttpContextAccessor accessor) : ICurrentUser
{
    public string Id => User?.GetObjectId() ?? throw Missing("object identifier");

    public string Email => User?.FindFirstValue("preferred_username") ?? throw Missing("user name");

    public string Name => User?.FindFirstValue("name") ?? User?.FindFirstValue(ClaimTypes.Name) ?? Email;

    private ClaimsPrincipal? User => accessor.HttpContext?.User;

    private static UnauthorizedAccessException Missing(string claim) => new($"The token has no {claim}.");
}
