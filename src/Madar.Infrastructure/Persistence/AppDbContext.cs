using Madar.Application.Common;
using Madar.Domain.Administration;
using Madar.Domain.Building;
using Madar.Domain.Previews;
using Madar.Domain.Projects;
using Madar.Domain.Users;
using Microsoft.EntityFrameworkCore;

namespace Madar.Infrastructure.Persistence;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options), IAppDbContext
{
    /// <summary>The only schema this application may use in the shared database.</summary>
    public const string Schema = "madar";

    public DbSet<Project> Projects => Set<Project>();

    public DbSet<ProjectShare> ProjectShares => Set<ProjectShare>();

    public DbSet<ProjectFavorite> ProjectFavorites => Set<ProjectFavorite>();

    public DbSet<BuildRun> BuildRuns => Set<BuildRun>();

    public DbSet<BuildMessage> BuildMessages => Set<BuildMessage>();

    public DbSet<UserAccount> Users => Set<UserAccount>();

    public DbSet<PlatformSettings> PlatformSettings => Set<PlatformSettings>();

    public DbSet<PreviewTicket> PreviewTickets => Set<PreviewTicket>();

    public DbSet<PreviewVersion> PreviewVersions => Set<PreviewVersion>();

    public DbSet<PreviewSession> PreviewSessions => Set<PreviewSession>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasDefaultSchema(Schema);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
    }
}
