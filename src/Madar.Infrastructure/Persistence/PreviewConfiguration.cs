using Madar.Domain.Building;
using Madar.Domain.Previews;
using Madar.Domain.Projects;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Madar.Infrastructure.Persistence;

internal sealed class PreviewVersionConfiguration : IEntityTypeConfiguration<PreviewVersion>
{
    public void Configure(EntityTypeBuilder<PreviewVersion> builder)
    {
        builder.ToTable("preview_versions");
        builder.HasKey(version => version.Id);
        builder.Property(version => version.Id).ValueGeneratedNever();
        builder.Property(version => version.Commit).HasMaxLength(BuildRun.CommitLength).IsFixedLength();
        builder.Property(version => version.Kind).HasConversion<string>().HasMaxLength(16);
        builder.Property(version => version.State).HasConversion<string>().HasMaxLength(16);
        builder.Property(version => version.ScreensBlob).HasMaxLength(PreviewVersion.MaxBlobLength);
        builder.Property(version => version.PictureBlob).HasMaxLength(PreviewVersion.MaxBlobLength);
        builder.Property(version => version.ServerBlob).HasMaxLength(PreviewVersion.MaxBlobLength);
        builder.Property(version => version.Error).HasMaxLength(PreviewVersion.MaxErrorLength);
        builder.Property(version => version.CreatedAt);
        builder.HasOne<Project>().WithMany().HasForeignKey(version => version.ProjectId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(version => new { version.ProjectId, version.Commit }).IsUnique();
        builder.HasIndex(version => new { version.ProjectId, version.Kind, version.State, version.CreatedAt });
    }
}

internal sealed class PreviewTicketConfiguration : IEntityTypeConfiguration<PreviewTicket>
{
    public void Configure(EntityTypeBuilder<PreviewTicket> builder)
    {
        builder.ToTable("preview_tickets");
        builder.HasKey(ticket => ticket.Hash);
        builder.Property(ticket => ticket.Hash).HasMaxLength(PreviewTicket.HashLength).ValueGeneratedNever();
        builder.Property(ticket => ticket.UserId).HasMaxLength(PreviewTicket.MaxUserIdLength);
        builder.Property(ticket => ticket.ExpiresAt);
        builder.HasOne<Project>().WithMany().HasForeignKey(ticket => ticket.ProjectId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(ticket => ticket.ExpiresAt);
    }
}

internal sealed class PreviewSessionConfiguration : IEntityTypeConfiguration<PreviewSession>
{
    public void Configure(EntityTypeBuilder<PreviewSession> builder)
    {
        builder.ToTable("preview_sessions");
        builder.HasKey(session => session.ProjectId);
        builder.Property(session => session.ProjectId).ValueGeneratedNever();
        builder.Property(session => session.Commit).HasMaxLength(BuildRun.CommitLength).IsFixedLength();
        builder.Property(session => session.State).HasConversion<string>().HasMaxLength(16);
        builder.Property(session => session.StartedAt);
        builder.Property(session => session.LastUsedAt);
        builder.Property(session => session.Error).HasMaxLength(PreviewSession.MaxErrorLength);
        builder.HasOne<Project>().WithOne().HasForeignKey<PreviewSession>(session => session.ProjectId).OnDelete(DeleteBehavior.Cascade);
        builder.HasIndex(session => new { session.State, session.LastUsedAt });
    }
}
