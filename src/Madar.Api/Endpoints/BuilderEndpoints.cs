using Madar.Application.Building;
using Madar.Application.Previews;
using Mediator;
using Microsoft.AspNetCore.Http.HttpResults;

namespace Madar.Api.Endpoints;

internal static class BuilderEndpoints
{
    public static void MapBuilder(this IEndpointRouteBuilder routes)
    {
        var group = routes.MapGroup("/api/projects/{id:guid}/builder");

        group.MapGet("/", (Guid id, ISender sender, CancellationToken cancellationToken) =>
            Found(sender.Send(new GetBuilderQuery(id), cancellationToken)));
        group.MapGet("/conversation", (Guid id, ISender sender, CancellationToken cancellationToken) =>
            Found(sender.Send(new GetConversationQuery(id), cancellationToken)));
        group.MapPost("/messages", async (
            Guid id, MessageRequest request, ISender sender, CancellationToken cancellationToken) =>
            await sender.Send(new SendMessageCommand(id, request.Text), cancellationToken)
                ? Results.Accepted()
                : Results.NotFound());
        group.MapPost("/cancel", async (Guid id, ISender sender, CancellationToken cancellationToken) =>
            await sender.Send(new CancelRunCommand(id), cancellationToken) ? Results.Accepted() : Results.NotFound());

        group.MapGet("/preview", (Guid id, string? commit, ISender sender, CancellationToken cancellationToken) =>
            Found(sender.Send(new GetPreviewQuery(id, commit), cancellationToken)));
        group.MapGet("/preview/version", (Guid id, ISender sender, CancellationToken cancellationToken) =>
            Found(sender.Send(new GetPreviewVersionQuery(id), cancellationToken)));
        group.MapPost("/preview/ticket", async (Guid id, ISender sender, CancellationToken cancellationToken) =>
            await sender.Send(new IssuePreviewTicketCommand(id), cancellationToken) is { } ticket
                ? Results.Ok(new TicketResponse(ticket))
                : Results.NotFound());
        group.MapGet("/files", (Guid id, ISender sender, CancellationToken cancellationToken) =>
            Found(sender.Send(new ListFilesQuery(id), cancellationToken)));
        group.MapGet("/file", (Guid id, string path, ISender sender, CancellationToken cancellationToken) =>
            Found(sender.Send(new ReadFileQuery(id, path), cancellationToken)));
        group.MapGet("/commits", (Guid id, ISender sender, CancellationToken cancellationToken) =>
            Found(sender.Send(new ListCommitsQuery(id), cancellationToken)));
        group.MapGet("/work-items", (Guid id, ISender sender, CancellationToken cancellationToken) =>
            Found(sender.Send(new ListWorkItemsQuery(id), cancellationToken)));
        group.MapGet("/pipelines", (Guid id, ISender sender, CancellationToken cancellationToken) =>
            Found(sender.Send(new ListPipelineRunsQuery(id), cancellationToken)));
        group.MapGet("/live", (Guid id, ISender sender, CancellationToken cancellationToken) =>
            Found(sender.Send(new GetLiveQuery(id), cancellationToken)));
        group.MapPost("/deployments", (
            Guid id, DeployRequest request, ISender sender, CancellationToken cancellationToken) =>
            Found(sender.Send(new DeployCommand(id, request.Version), cancellationToken)));
    }

    private static async Task<Results<Ok<T>, NotFound>> Found<T>(ValueTask<T?> view)
        where T : class =>
        await view is { } value ? TypedResults.Ok(value) : TypedResults.NotFound();

    internal sealed record MessageRequest(string Text);

    internal sealed record DeployRequest(string Version);

    internal sealed record TicketResponse(string Ticket);
}
