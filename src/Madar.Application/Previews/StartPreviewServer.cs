using Madar.Application.Common;
using Madar.Application.Projects;
using Madar.Domain.Previews;
using Mediator;
using Microsoft.EntityFrameworkCore;

namespace Madar.Application.Previews;

/// <summary>
/// Starts the project's whole app in its sandbox with the server package of the latest saved version, or reports
/// how it is doing: Starting, Ready, Waiting with a place in the queue, or Failed in plain words. The studio calls
/// it every 5 seconds while the preview is open; each call counts as a use. Null when the person may not see the project.
/// </summary>
public sealed record StartPreviewServerCommand(Guid ProjectId) : ICommand<PreviewServer?>;

public sealed class StartPreviewServerHandler(
    IAppDbContext db,
    ICurrentUser user,
    IPreviewSessions sessions,
    IPreviewStore store,
    TimeProvider clock) : ICommandHandler<StartPreviewServerCommand, PreviewServer?>
{
    public const string ServerPackage = "server.zip";

    public async ValueTask<PreviewServer?> Handle(StartPreviewServerCommand command, CancellationToken cancellationToken)
    {
        var visible = await db.ProjectsVisibleTo(user.Id)
            .AsNoTracking()
            .AnyAsync(project => project.Id == command.ProjectId, cancellationToken);
        if (!visible)
        {
            return null;
        }

        if (!sessions.IsAvailable)
        {
            return new(PreviewServerState.Unavailable, null, null, null);
        }

        var commit = await db.PreviewVersions
            .AsNoTracking()
            .Where(version => version.ProjectId == command.ProjectId
                && version.Kind == PreviewVersionKind.Merged
                && version.State == PreviewVersionState.Ready
                && version.ServerBlob != null)
            .OrderByDescending(version => version.CreatedAt)
            .Select(version => version.Commit)
            .FirstOrDefaultAsync(cancellationToken);
        if (commit is null)
        {
            return new(PreviewServerState.Unavailable, null, null, "The whole app comes with the next merged change.");
        }

        var now = clock.GetUtcNow();
        var session = await db.PreviewSessions.FirstOrDefaultAsync(saved => saved.ProjectId == command.ProjectId, cancellationToken);
        PreviewServer server;
        if (session is null)
        {
            session = PreviewSession.Start(command.ProjectId, commit, now);
            db.PreviewSessions.Add(session);
            server = await SendAsync(session, cancellationToken);
        }
        else if (session.Commit != commit || session.State == PreviewSessionState.Released)
        {
            session.Restart(commit, now);
            server = await SendAsync(session, cancellationToken);
        }
        else if (session.State == PreviewSessionState.Waiting)
        {
            // Asks again for a sandbox, keeping its place in the queue.
            server = await SendAsync(session, cancellationToken);
        }
        else if (session.State == PreviewSessionState.Failed)
        {
            // Stays failed until a new version: starting the same package again would fail the same way.
            server = new(PreviewServerState.Failed, null, null, session.Error);
        }
        else
        {
            server = await AskAsync(() => sessions.GetAsync(command.ProjectId, cancellationToken));
            if (server.State == PreviewServerState.Released)
            {
                // The pool gave the sandbox back or lost it: start again on a fresh one.
                session.Restart(commit, now);
                server = await SendAsync(session, cancellationToken);
            }
        }

        Apply(session, server);
        session.Used(now);
        await db.SaveChangesAsync(cancellationToken);

        int? position = session.State == PreviewSessionState.Waiting
            ? await db.PreviewSessions.CountAsync(
                other => other.State == PreviewSessionState.Waiting && other.StartedAt < session.StartedAt,
                cancellationToken) + 1
            : null;
        return new(server.State, session.Commit, position, session.Error);
    }

    /// <summary>What Madar shows of a project's sandbox, from its own database only: no call to the pool.</summary>
    public static PreviewServer Describe(PreviewSession? session) =>
        session is null
            ? new(PreviewServerState.Released, null, null, null)
            : new(Enum.Parse<PreviewServerState>(session.State.ToString()), session.Commit, null, session.Error);

    private async Task<PreviewServer> SendAsync(PreviewSession session, CancellationToken cancellationToken)
    {
        await using var package = await store.OpenAsync(session.ProjectId, session.Commit, ServerPackage, cancellationToken);
        return package is null
            ? new(PreviewServerState.Failed, null, null, "This version's server package is missing. It comes back with the next merged change.")
            : await AskAsync(() => sessions.StartAsync(session.ProjectId, session.Commit, package, cancellationToken));
    }

    private static async Task<PreviewServer> AskAsync(Func<Task<PreviewServer>> ask)
    {
        try
        {
            return await ask();
        }
        catch (Exception error) when (error is HttpRequestException or InvalidOperationException
            || (error is TaskCanceledException && error.InnerException is TimeoutException))
        {
            return new(PreviewServerState.Failed, null, null, "The preview sandbox could not be reached. Try again in a moment.");
        }
    }

    private static void Apply(PreviewSession session, PreviewServer server)
    {
        switch (server.State)
        {
            case PreviewServerState.Ready:
                session.Ready();
                break;
            case PreviewServerState.Waiting:
                session.Wait();
                break;
            case PreviewServerState.Failed:
                session.Fail(server.Error ?? "The app stopped.");
                break;
            case PreviewServerState.Released:
                session.Release();
                break;
        }
    }
}
