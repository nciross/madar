using Madar.Domain.Administration;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Madar.Infrastructure.Persistence;

internal sealed class PlatformSettingsConfiguration : IEntityTypeConfiguration<PlatformSettings>
{
    public void Configure(EntityTypeBuilder<PlatformSettings> builder)
    {
        builder.ToTable("platform_settings");
        builder.HasKey(settings => settings.Id);
        builder.Property(settings => settings.Id).ValueGeneratedNever();
        builder.Property(settings => settings.AzureSubscriptionId);
        builder.Property(settings => settings.DevOpsOrganization).HasMaxLength(PlatformSettings.MaxOrganizationLength);
        builder.Property(settings => settings.AiEndpoint).HasMaxLength(200);
        builder.Property(settings => settings.AiDeployment).HasMaxLength(64);
        builder.Property(settings => settings.ChangedBy).HasMaxLength(64);
        builder.Property(settings => settings.ChangedAt);
        builder.HasIndex(settings => settings.ChangedAt);
    }
}
