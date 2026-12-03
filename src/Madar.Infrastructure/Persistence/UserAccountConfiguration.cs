using Madar.Domain.Projects;
using Madar.Domain.Users;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Madar.Infrastructure.Persistence;

internal sealed class UserAccountConfiguration : IEntityTypeConfiguration<UserAccount>
{
    public void Configure(EntityTypeBuilder<UserAccount> builder)
    {
        builder.ToTable("users");
        builder.HasKey(user => user.Id);
        builder.Property(user => user.Id).HasMaxLength(64).ValueGeneratedNever();
        builder.Property(user => user.Email).HasMaxLength(320);
        builder.Property(user => user.Name).HasMaxLength(256);
        builder.HasIndex(user => user.Email);
    }
}

internal sealed class ProjectShareConfiguration : IEntityTypeConfiguration<ProjectShare>
{
    public void Configure(EntityTypeBuilder<ProjectShare> builder)
    {
        builder.ToTable("project_shares");
        builder.HasKey(share => new { share.ProjectId, share.UserId });
        builder.Property(share => share.SharedAt);
        builder.HasOne<Project>().WithMany().HasForeignKey(share => share.ProjectId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<UserAccount>().WithMany().HasForeignKey(share => share.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(share => share.UserId);
    }
}
