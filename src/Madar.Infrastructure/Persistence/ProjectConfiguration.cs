using Madar.Domain.Projects;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Madar.Infrastructure.Persistence;

internal sealed class ProjectConfiguration : IEntityTypeConfiguration<Project>
{
    public void Configure(EntityTypeBuilder<Project> builder)
    {
        builder.ToTable("projects");
        builder.HasKey(project => project.Id);
        builder.Property(project => project.Id).ValueGeneratedNever();
        builder.Property(project => project.Slug).HasMaxLength(19);
        builder.HasIndex(project => project.Slug).IsUnique();
        builder.Property(project => project.Name).HasMaxLength(Project.MaxNameLength);
        builder.Property(project => project.Description).HasMaxLength(Project.MaxDescriptionLength);
        builder.Property(project => project.Kind).HasConversion<string>().HasMaxLength(16);
        builder.Property(project => project.OwnerId).HasMaxLength(64);
        builder.Property(project => project.CreatedAt);
        builder.Property(project => project.LiveSince);
        builder.Property(project => project.Logo).HasMaxLength(ProjectLogo.MaxLength);
        builder.HasIndex(project => project.CreatedAt);
    }
}
