using Madar.Application.Common;
using Microsoft.Identity.Web;

namespace Madar.Api.Security;

internal sealed class HttpCurrentUser(IHttpContextAccessor accessor) : ICurrentUser
{
    public string Id =>
        accessor.HttpContext?.User.GetObjectId()
        ?? throw new UnauthorizedAccessException("The token has no object identifier.");
}
