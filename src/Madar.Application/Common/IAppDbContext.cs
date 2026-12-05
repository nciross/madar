using Madar.Domain.Administration;
using Madar.Domain.Building;
using Madar.Domain.Previews;
using Madar.Domain.Projects;
using Madar.Domain.Users;
using Microsoft.EntityFrameworkCore;

namespace Madar.Application.Common;

public interface IAppDbContext
{
    DbSet<Project> Projects { get; }

    DbSet<ProjectShare> ProjectShares { get; }

    DbSet<ProjectFavorite> ProjectFavorites { get; }

    DbSet<BuildRun> BuildRuns { get; }

    DbSet<BuildMessage> BuildMessages { get; }

    DbSet<UserAccount> Users { get; }

    DbSet<PlatformSettings> PlatformSettings { get; }

    DbSet<PreviewTicket> PreviewTickets { get; }

    DbSet<PreviewVersion> PreviewVersions { get; }

    DbSet<PreviewSession> PreviewSessions { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken);
}
