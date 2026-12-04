using Madar.Domain.Previews;
using Madar.Domain.Projects;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Madar.Infrastructure.Persistence;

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
