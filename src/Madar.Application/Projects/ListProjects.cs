using Madar.Application.Common;
using Madar.Domain.Previews;
using Mediator;
using Microsoft.EntityFrameworkCore;

namespace Madar.Application.Projects;

/// <summary>The projects the signed-in user owns or that were shared with them, newest first.</summary>
public sealed record ListProjectsQuery : IQuery<IReadOnlyList<ProjectDto>>;

public sealed class ListProjectsHandler(IAppDbContext db, ICurrentUser user)
    : IQueryHandler<ListProjectsQuery, IReadOnlyList<ProjectDto>>
{
    private const int PageSize = 200;

    public async ValueTask<IReadOnlyList<ProjectDto>> Handle(
        ListProjectsQuery query,
        CancellationToken cancellationToken)
    {
        var userId = user.Id;
        var projects = await db.ProjectsVisibleTo(userId)
            .AsNoTracking()
            .OrderByDescending(project => project.CreatedAt)
            .Take(PageSize)
            .Select(project => new ProjectDto(
                project.Id,
                project.Name,
                project.Description,
                project.Kind,
                project.OwnerId == userId,
                db.ProjectFavorites.Any(favorite => favorite.ProjectId == project.Id && favorite.UserId == userId),
                db.Users.Where(owner => owner.Id == project.OwnerId).Select(owner => owner.Name).FirstOrDefault(),
                project.CreatedAt,
                project.LiveSince,
                project.Logo ?? string.Empty,
                db.PreviewVersions
                    .Where(version => version.ProjectId == project.Id
                        && version.Kind == PreviewVersionKind.Merged
                        && version.State == PreviewVersionState.Ready
                        && version.PictureBlob != null)
                    .OrderByDescending(version => version.CreatedAt)
                    .Select(version => version.Commit)
                    .FirstOrDefault()))
            .ToListAsync(cancellationToken);

        // Projects from before logos were chosen get one from their words.
        return [.. projects.Select(project => project.Logo.Length > 0
            ? project
            : project with { Logo = LogoGuess.From(project.Name, project.Description, project.Kind) })];
    }
}
