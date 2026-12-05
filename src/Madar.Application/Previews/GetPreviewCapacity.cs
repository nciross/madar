using Madar.Application.Common;
using Madar.Domain.Previews;
using Mediator;
using Microsoft.EntityFrameworkCore;

namespace Madar.Application.Previews;

/// <param name="Available">A sandbox pool is configured; without one, previews show screens with temporary data.</param>
/// <param name="Running">Sandboxes starting or running an app now.</param>
/// <param name="Waiting">Projects waiting for a free sandbox.</param>
/// <param name="Ready">Sandboxes the pool keeps ready, so a preview starts at once.</param>
/// <param name="Max">Sandboxes the pool runs at most.</param>
/// <param name="IdleMinutes">A sandbox unused this long is given back.</param>
public sealed record PreviewCapacityDto(bool Available, int Running, int Waiting, int Ready, int Max, int IdleMinutes);

/// <summary>How the whole-app previews use the sandbox pool, for administrators. From Madar's own records only.</summary>
public sealed record GetPreviewCapacityQuery : IQuery<PreviewCapacityDto>;

public sealed class GetPreviewCapacityHandler(IAppDbContext db, IPreviewSessions sessions, PreviewPoolSize pool)
    : IQueryHandler<GetPreviewCapacityQuery, PreviewCapacityDto>
{
    public async ValueTask<PreviewCapacityDto> Handle(GetPreviewCapacityQuery query, CancellationToken cancellationToken)
    {
        var counts = await db.PreviewSessions
            .AsNoTracking()
            .Where(session => session.State == PreviewSessionState.Starting
                || session.State == PreviewSessionState.Ready
                || session.State == PreviewSessionState.Waiting)
            .GroupBy(session => session.State == PreviewSessionState.Waiting)
            .Select(group => new { Waiting = group.Key, Count = group.Count() })
            .ToListAsync(cancellationToken);
        return new PreviewCapacityDto(
            sessions.IsAvailable,
            counts.Where(count => !count.Waiting).Sum(count => count.Count),
            counts.Where(count => count.Waiting).Sum(count => count.Count),
            pool.Ready,
            pool.Max,
            (int)PreviewSession.IdleLimit.TotalMinutes);
    }
}
