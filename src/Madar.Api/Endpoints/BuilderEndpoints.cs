using Madar.Application.Building;
using Madar.Application.Previews;
using Mediator;
using Microsoft.AspNetCore.Mvc;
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
        group.MapGet("/preview/saved", (Guid id, HttpContext context, ISender sender, CancellationToken cancellationToken) =>
            // Text, not a script: the studio passes it into the preview frame; Madar's origin never runs it.
            Saved(context, sender.Send(new GetSavedPreviewQuery(id, SavedPreviewFile.Screens), cancellationToken), "text/plain; charset=utf-8"));
        group.MapGet("/picture", (Guid id, HttpContext context, ISender sender, CancellationToken cancellationToken) =>
            Saved(context, sender.Send(new GetSavedPreviewQuery(id, SavedPreviewFile.Picture), cancellationToken), "image/png"));
        group.MapPost("/preview/ticket", async (Guid id, ISender sender, CancellationToken cancellationToken) =>
            await sender.Send(new IssuePreviewTicketCommand(id), cancellationToken) is { } ticket
                ? Results.Ok(new TicketResponse(ticket))
                : Results.NotFound());
        group.MapPost("/preview/server", (Guid id, ISender sender, CancellationToken cancellationToken) =>
            Found(sender.Send(new StartPreviewServerCommand(id), cancellationToken)))
            .RequireRateLimiting(PreviewServerLimit.Policy);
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

    // A saved file changes only with its commit: the commit is its ETag, and the browser keeps it privately.
    private static async Task<IResult> Saved(HttpContext context, ValueTask<SavedPreview?> view, string contentType)
    {
        if (await view is not { } saved)
        {
            return Results.NotFound();
        }

        var tag = new Microsoft.Net.Http.Headers.EntityTagHeaderValue($"\"{saved.Commit}\"");
        context.Response.Headers.CacheControl = "private, no-cache";
        return Results.Stream(saved.Content, contentType, entityTag: tag);
    }

    private static async Task<Results<Ok<T>, NotFound>> Found<T>(ValueTask<T?> view)
        where T : class =>
        await view is { } value ? TypedResults.Ok(value) : TypedResults.NotFound();

    internal sealed record MessageRequest(string Text);

    internal sealed record DeployRequest(string Version);

    internal sealed record TicketResponse(string Ticket);
}
