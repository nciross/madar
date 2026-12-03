using Madar.Application.Common;
using Madar.Domain.Projects;
using Microsoft.EntityFrameworkCore;

namespace Madar.Application.Projects;

internal static class ProjectAccess
{
    /// <summary>The projects a person owns or that were shared with them.</summary>
    public static IQueryable<Project> ProjectsVisibleTo(this IAppDbContext db, string userId) =>
        db.Projects.Where(project => project.OwnerId == userId
            || db.ProjectShares.Any(share => share.ProjectId == project.Id && share.UserId == userId));

    public static Task<bool> OwnsAsync(
        this IAppDbContext db,
        Guid projectId,
        ICurrentUser user,
        CancellationToken cancellationToken)
    {
        var userId = user.Id;
        return db.Projects.AnyAsync(
            project => project.Id == projectId && project.OwnerId == userId, cancellationToken);
    }
}
