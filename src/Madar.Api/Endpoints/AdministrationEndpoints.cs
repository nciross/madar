using Madar.Api.Security;
using Madar.Application.Administration;
using Madar.Application.Previews;
using Mediator;

namespace Madar.Api.Endpoints;

internal static class AdministrationEndpoints
{
    public static void MapAdministration(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/admin").RequireAuthorization(Policies.Admin);

        group.MapGet("/settings", async (ISender sender, CancellationToken cancellationToken) =>
            TypedResults.Ok(await sender.Send(new ListPlatformSettingsQuery(), cancellationToken)));

        group.MapPut("/settings", async (
            SavePlatformSettingsCommand command,
            ISender sender,
            CancellationToken cancellationToken) =>
            TypedResults.Ok(await sender.Send(command, cancellationToken)));

        group.MapGet("/previews", async (ISender sender, CancellationToken cancellationToken) =>
            TypedResults.Ok(await sender.Send(new GetPreviewCapacityQuery(), cancellationToken)));
    }
}
