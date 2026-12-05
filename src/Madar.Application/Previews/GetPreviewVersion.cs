using Madar.Application.Common;
using Madar.Application.Projects;
using Madar.Domain.Building;
using Madar.Domain.Previews;
using Mediator;
using Microsoft.EntityFrameworkCore;

namespace Madar.Application.Previews;

/// <param name="Source">"task" while the AI is writing a task branch, "main" otherwise.</param>
/// <param name="Branch">The task branch, when <paramref name="Source"/> is "task".</param>
/// <param name="Commit">The last commit the AI pushed to that branch; null for main.</param>
/// <param name="Running">A run is queued or running, so the studio checks again every second.</param>
/// <param name="Server">The project's whole-app sandbox, or null when no sandbox pool is configured.</param>
/// <param name="Saved">The latest merged version kept by Madar, or null.</param>
public sealed record PreviewVersionDto(
    string Source,
    string? Branch,
    string? Commit,
    bool Running,
    PreviewServer? Server,
    SavedVersionDto? Saved = null);

public sealed record SavedVersionDto(string Commit, PreviewVersionState State);

/// <summary>What the preview should show now. Read from Madar's database only, so the studio can ask
/// every second without calling Azure DevOps. Null when the signed-in user may not see the project.</summary>
public sealed record GetPreviewVersionQuery(Guid ProjectId) : IQuery<PreviewVersionDto?>;

public sealed class GetPreviewVersionHandler(IAppDbContext db, ICurrentUser user, IPreviewSessions sessions)
    : IQueryHandler<GetPreviewVersionQuery, PreviewVersionDto?>
{
    public async ValueTask<PreviewVersionDto?> Handle(GetPreviewVersionQuery query, CancellationToken cancellationToken)
    {
        var visible = await db.ProjectsVisibleTo(user.Id)
            .AsNoTracking()
            .AnyAsync(project => project.Id == query.ProjectId, cancellationToken);
        if (!visible)
        {
            return null;
        }

        var run = await db.BuildRuns
            .AsNoTracking()
            .Where(saved => saved.ProjectId == query.ProjectId
                && (saved.Status == BuildStatus.Queued || saved.Status == BuildStatus.Running))
            .Select(saved => new { saved.PreviewBranch, saved.PreviewCommit })
            .FirstOrDefaultAsync(cancellationToken);
        // Madar's own record only: asking the pool here would hand out a sandbox on every poll.
        var server = sessions.IsAvailable
            ? StartPreviewServerHandler.Describe(await db.PreviewSessions
                .AsNoTracking()
                .FirstOrDefaultAsync(session => session.ProjectId == query.ProjectId, cancellationToken))
            : null;
        var saved = await db.PreviewVersions
            .AsNoTracking()
            .Where(version => version.ProjectId == query.ProjectId && version.Kind == PreviewVersionKind.Merged)
            .OrderByDescending(version => version.CreatedAt)
            .Select(version => new SavedVersionDto(version.Commit, version.State))
            .FirstOrDefaultAsync(cancellationToken);

        return run?.PreviewCommit is { } commit
            ? new PreviewVersionDto("task", run.PreviewBranch, commit.Trim(), Running: true, server, saved)
            : new PreviewVersionDto("main", null, null, Running: run is not null, server, saved);
    }
}
