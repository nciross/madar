using Madar.Application.Common;
using Madar.Domain.Previews;
using Mediator;
using Microsoft.EntityFrameworkCore;

namespace Madar.Application.Previews;

/// <summary>Gives back the sandboxes of previews nobody used for 15 minutes (data-model.md, PreviewSession).</summary>
public sealed record ReleaseIdleSessionsCommand : ICommand<int>;

public sealed class ReleaseIdleSessionsHandler(IAppDbContext db, IPreviewSessions sessions, TimeProvider clock)
    : ICommandHandler<ReleaseIdleSessionsCommand, int>
{
    private const int Batch = 50;

    public async ValueTask<int> Handle(ReleaseIdleSessionsCommand command, CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        var idleSince = now - PreviewSession.IdleLimit;
        var idle = await db.PreviewSessions
            .Where(session => session.State != PreviewSessionState.Released && session.LastUsedAt <= idleSince)
            .OrderBy(session => session.LastUsedAt)
            .Take(Batch)
            .ToListAsync(cancellationToken);
        foreach (var session in idle)
        {
            await sessions.ReleaseAsync(session.ProjectId, cancellationToken);
            session.Release();
        }

        await db.SaveChangesAsync(cancellationToken);
        return idle.Count;
    }
}
