using Madar.Domain.Projects;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Madar.Infrastructure.Persistence;

internal sealed class ProjectFavoriteConfiguration : IEntityTypeConfiguration<ProjectFavorite>
{
    public void Configure(EntityTypeBuilder<ProjectFavorite> builder)
    {
        builder.ToTable("project_favorites");
        builder.HasKey(favorite => new { favorite.UserId, favorite.ProjectId });
        builder.Property(favorite => favorite.UserId).HasMaxLength(64);
        builder.HasOne<Project>().WithMany().HasForeignKey(favorite => favorite.ProjectId).OnDelete(DeleteBehavior.Cascade);
    }
}
