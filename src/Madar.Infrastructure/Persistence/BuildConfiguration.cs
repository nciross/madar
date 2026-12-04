using Madar.Domain.Building;
using Madar.Domain.Projects;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Madar.Infrastructure.Persistence;

internal sealed class BuildRunConfiguration : IEntityTypeConfiguration<BuildRun>
{
    public void Configure(EntityTypeBuilder<BuildRun> builder)
    {
        builder.ToTable("build_runs");
        builder.HasKey(run => run.Id);
        builder.Property(run => run.Id).ValueGeneratedNever();
        builder.Property(run => run.RequestedBy).HasMaxLength(64);
        builder.Property(run => run.Status).HasConversion<string>().HasMaxLength(16);
        builder.Property(run => run.Step).HasMaxLength(BuildRun.MaxStepLength);
        builder.Property(run => run.Error).HasMaxLength(BuildRun.MaxErrorLength);
        builder.Property(run => run.Model).HasMaxLength(100);
        builder.Property(run => run.PreviewBranch).HasMaxLength(BuildRun.MaxBranchLength);
        builder.Property(run => run.PreviewCommit).HasMaxLength(BuildRun.CommitLength).IsFixedLength();
        builder.Property(run => run.CreatedAt);
        builder.Property(run => run.Version).IsConcurrencyToken();
        builder.HasOne<Project>().WithMany().HasForeignKey(run => run.ProjectId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(run => new { run.Status, run.CreatedAt });
        builder.HasIndex(run => new { run.RequestedBy, run.CreatedAt });

        // One active run per project, even when two requests arrive together.
        builder.HasIndex(run => run.ProjectId)
            .IsUnique()
            .HasFilter("\"Status\" IN ('Queued', 'Running')")
            .HasDatabaseName("IX_build_runs_one_active");
    }
}

internal sealed class BuildMessageConfiguration : IEntityTypeConfiguration<BuildMessage>
{
    public void Configure(EntityTypeBuilder<BuildMessage> builder)
    {
        builder.ToTable("build_messages");
        builder.HasKey(message => message.Id);
        builder.Property(message => message.Id).ValueGeneratedNever();
        builder.Property(message => message.Author).HasConversion<string>().HasMaxLength(16);
        builder.Property(message => message.Text).HasMaxLength(BuildMessage.MaxTextLength);
        builder.Property(message => message.CreatedAt);
        builder.HasOne<Project>().WithMany().HasForeignKey(message => message.ProjectId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(message => new { message.ProjectId, message.CreatedAt });
    }
}
