using Madar.Application.DevOps;
using Microsoft.AspNetCore.Diagnostics;

namespace Madar.Api.Security;

internal sealed class DevOpsExceptionHandler : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        if (exception is not DevOpsException)
        {
            return false;
        }

        await TypedResults.Problem(title: exception.Message, statusCode: StatusCodes.Status502BadGateway)
            .ExecuteAsync(httpContext);
        return true;
    }
}
