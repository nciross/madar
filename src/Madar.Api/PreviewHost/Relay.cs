using System.Collections.Concurrent;
using System.Net.Http.Headers;
using Madar.Application.Previews;
using Mediator;

namespace Madar.Api.PreviewHost;

/// <summary>
/// Relays the preview frame's calls, /p/{ticket}/api/*, to the app running in the project's sandbox. The ticket is
/// the only credential: nothing of the caller is forwarded except the content type and accept headers, and requests
/// and answers are limited to 5 MB and 30 seconds (contracts/preview-api.md).
/// </summary>
internal static class Relay
{
    public const long MaxBytes = 5L * 1024 * 1024;
    private static readonly TimeSpan Limit = TimeSpan.FromSeconds(30);

    public static void Map(WebApplication app) => app.Map("/p/{ticket}/api/{**path}", RelayAsync);

    private static async Task RelayAsync(
        HttpContext context,
        string ticket,
        PreviewHostApp.TicketCache tickets,
        UseNotes uses,
        ISender sender,
        IPreviewSessions sessions)
    {
        var aborted = context.RequestAborted;
        var prefix = "/p/" + ticket;
        var path = context.Request.Path.ToUriComponent();
        if (!path.StartsWith(prefix + "/api/", StringComparison.Ordinal)
            || !IsPlain(path[prefix.Length..])
            || await tickets.ProjectOfAsync(ticket, sender, aborted) is not { } project)
        {
            context.Response.StatusCode = StatusCodes.Status404NotFound;
            return;
        }

        // The frame runs in a sandbox with an opaque origin; the ticket in the address, not a cookie, grants access.
        context.Response.Headers.AccessControlAllowOrigin = "*";
        if (HttpMethods.IsOptions(context.Request.Method))
        {
            context.Response.Headers.AccessControlAllowMethods = "GET, POST, PUT, PATCH, DELETE";
            context.Response.Headers.AccessControlAllowHeaders = "content-type, accept";
            context.Response.Headers.AccessControlMaxAge = "600";
            context.Response.StatusCode = StatusCodes.Status204NoContent;
            return;
        }

        var body = await ReadAtMostAsync(context.Request.Body, context.Request.ContentLength, aborted);
        if (body is null)
        {
            await Answer(context, StatusCodes.Status413PayloadTooLarge, "The request is larger than 5 MB.");
            return;
        }

        using var request = new HttpRequestMessage(
            new HttpMethod(context.Request.Method),
            new Uri(path[prefix.Length..] + context.Request.QueryString.ToUriComponent(), UriKind.Relative));
        if (body.Length > 0 || HttpMethods.IsPost(context.Request.Method) || HttpMethods.IsPut(context.Request.Method)
            || HttpMethods.IsPatch(context.Request.Method))
        {
            request.Content = new ByteArrayContent(body);
            if (MediaTypeHeaderValue.TryParse(context.Request.ContentType, out var type))
            {
                request.Content.Headers.ContentType = type;
            }
        }

        if (context.Request.Headers.Accept.ToString() is { Length: > 0 } accept)
        {
            request.Headers.TryAddWithoutValidation("Accept", accept);
        }

        await uses.NoteAsync(project, sender, aborted);
        using var limit = CancellationTokenSource.CreateLinkedTokenSource(aborted);
        limit.CancelAfter(Limit);
        try
        {
            using var response = await sessions.SendAsync(project, request, limit.Token);
            var answer = await ReadAtMostAsync(
                await response.Content.ReadAsStreamAsync(limit.Token), response.Content.Headers.ContentLength, limit.Token);
            if (answer is null)
            {
                await Answer(context, StatusCodes.Status502BadGateway, "The app's answer is larger than 5 MB.");
                return;
            }

            context.Response.StatusCode = (int)response.StatusCode;
            if (response.Content.Headers.ContentType is { } contentType)
            {
                context.Response.ContentType = contentType.ToString();
            }

            await context.Response.Body.WriteAsync(answer, aborted);
        }
        catch (OperationCanceledException) when (!aborted.IsCancellationRequested)
        {
            await Answer(context, StatusCodes.Status504GatewayTimeout, "The app took more than 30 seconds to answer.");
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException)
        {
            await Answer(context, StatusCodes.Status502BadGateway, "The app's sandbox could not be reached.");
        }
    }

    /// <summary>Only the app's own API: no dot segments, encoded slashes or backslashes that could leave /api.</summary>
    private static bool IsPlain(string path) =>
        !path.Contains("..", StringComparison.Ordinal)
        && !path.Contains('\\', StringComparison.Ordinal)
        && !path.Contains("%2e", StringComparison.OrdinalIgnoreCase)
        && !path.Contains("%2f", StringComparison.OrdinalIgnoreCase)
        && !path.Contains("%5c", StringComparison.OrdinalIgnoreCase);

    private static async Task<byte[]?> ReadAtMostAsync(Stream stream, long? length, CancellationToken cancellationToken)
    {
        if (length > MaxBytes)
        {
            return null;
        }

        using var copy = new MemoryStream();
        var buffer = new byte[81920];
        int read;
        while ((read = await stream.ReadAsync(buffer, cancellationToken)) > 0)
        {
            if (copy.Length + read > MaxBytes)
            {
                return null;
            }

            copy.Write(buffer, 0, read);
        }

        return copy.ToArray();
    }

    private static Task Answer(HttpContext context, int status, string text)
    {
        context.Response.StatusCode = status;
        context.Response.ContentType = "text/plain; charset=utf-8";
        return context.Response.WriteAsync(text, context.RequestAborted);
    }

    /// <summary>Notes a preview's use at most once a minute per project, so a busy preview doesn't write on every call.</summary>
    internal sealed class UseNotes(TimeProvider clock)
    {
        private readonly ConcurrentDictionary<Guid, DateTimeOffset> _noted = new();

        public async Task NoteAsync(Guid project, ISender sender, CancellationToken cancellationToken)
        {
            var now = clock.GetUtcNow();
            if (_noted.TryGetValue(project, out var last) && now - last < Madar.Domain.Previews.PreviewSession.UseInterval)
            {
                return;
            }

            _noted[project] = now;
            await sender.Send(new NotePreviewUseCommand(project), cancellationToken);
        }
    }
}
