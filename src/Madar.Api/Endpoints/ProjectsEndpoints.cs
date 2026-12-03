using Madar.Application.Projects;
using Madar.Application.Users;
using Mediator;
using Microsoft.AspNetCore.Http.HttpResults;

namespace Madar.Api.Endpoints;

internal static class ProjectsEndpoints
{
    public static void MapProjects(this IEndpointRouteBuilder routes)
    {
        routes.MapPut("/api/me", async (ISender sender, CancellationToken cancellationToken) =>
        {
            await sender.Send(new RegisterUserCommand(), cancellationToken);
            return TypedResults.NoContent();
        });

        var group = routes.MapGroup("/api/projects");

        group.MapGet("/", async (ISender sender, CancellationToken cancellationToken) =>
            TypedResults.Ok(await sender.Send(new ListProjectsQuery(), cancellationToken)));

        group.MapPost("/", async (CreateProjectCommand command, ISender sender, CancellationToken cancellationToken) =>
        {
            var project = await sender.Send(command, cancellationToken);
            return TypedResults.Created($"/api/projects/{project.Id}", project);
        });

        group.MapPut("/{id:guid}/favorite", (Guid id, ISender sender, CancellationToken cancellationToken) =>
            SetFavorite(new SetFavoriteCommand(id, IsFavorite: true), sender, cancellationToken));

        group.MapDelete("/{id:guid}/favorite", (Guid id, ISender sender, CancellationToken cancellationToken) =>
            SetFavorite(new SetFavoriteCommand(id, IsFavorite: false), sender, cancellationToken));

        group.MapPut("/{id:guid}/live", (Guid id, ISender sender, CancellationToken cancellationToken) =>
            SetLive(new SetProjectLiveCommand(id, IsLive: true), sender, cancellationToken));

        group.MapDelete("/{id:guid}/live", (Guid id, ISender sender, CancellationToken cancellationToken) =>
            SetLive(new SetProjectLiveCommand(id, IsLive: false), sender, cancellationToken));

        group.MapGet("/{id:guid}/shares", async Task<Results<Ok<IReadOnlyList<ProjectShareDto>>, NotFound>> (
            Guid id, ISender sender, CancellationToken cancellationToken) =>
            await sender.Send(new ListProjectSharesQuery(id), cancellationToken) is { } shares
                ? TypedResults.Ok(shares)
                : TypedResults.NotFound());

        group.MapPost("/{id:guid}/shares", async Task<Results<Ok<ProjectShareDto>, NotFound>> (
            Guid id, ShareRequest request, ISender sender, CancellationToken cancellationToken) =>
            await sender.Send(new ShareProjectCommand(id, request.Email), cancellationToken) is { } share
                ? TypedResults.Ok(share)
                : TypedResults.NotFound());

        group.MapDelete("/{id:guid}/shares/{userId}", async Task<Results<NoContent, NotFound>> (
            Guid id, string userId, ISender sender, CancellationToken cancellationToken) =>
            await sender.Send(new UnshareProjectCommand(id, userId), cancellationToken)
                ? TypedResults.NoContent()
                : TypedResults.NotFound());
    }

    private static async Task<Results<NoContent, NotFound>> SetFavorite(
        SetFavoriteCommand command,
        ISender sender,
        CancellationToken cancellationToken) =>
        await sender.Send(command, cancellationToken) ? TypedResults.NoContent() : TypedResults.NotFound();

    private static async Task<Results<NoContent, NotFound>> SetLive(
        SetProjectLiveCommand command,
        ISender sender,
        CancellationToken cancellationToken) =>
        await sender.Send(command, cancellationToken) ? TypedResults.NoContent() : TypedResults.NotFound();

    internal sealed record ShareRequest(string Email);
}
