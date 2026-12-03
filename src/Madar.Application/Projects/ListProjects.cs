using Madar.Application.Common;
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
        return await db.ProjectsVisibleTo(userId)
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
                project.LiveSince))
            .ToListAsync(cancellationToken);
    }
}
