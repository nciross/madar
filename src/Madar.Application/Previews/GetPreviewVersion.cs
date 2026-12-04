using Madar.Application.Common;
using Madar.Application.Projects;
using Madar.Domain.Building;
using Mediator;
using Microsoft.EntityFrameworkCore;

namespace Madar.Application.Previews;

/// <param name="Source">"task" while the AI is writing a task branch, "main" otherwise.</param>
/// <param name="Branch">The task branch, when <paramref name="Source"/> is "task".</param>
/// <param name="Commit">The last commit the AI pushed to that branch; null for main.</param>
/// <param name="Running">A run is queued or running, so the studio checks again every second.</param>
/// <param name="Server">The project's whole-app sandbox, or null when no sandbox pool is configured.</param>
public sealed record PreviewVersionDto(
    string Source,
    string? Branch,
    string? Commit,
    bool Running,
    PreviewServer? Server);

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
        var server = sessions.IsAvailable ? await sessions.GetAsync(query.ProjectId, cancellationToken) : null;

        return run?.PreviewCommit is { } commit
            ? new PreviewVersionDto("task", run.PreviewBranch, commit.Trim(), Running: true, server)
            : new PreviewVersionDto("main", null, null, Running: run is not null, server);
    }
}
