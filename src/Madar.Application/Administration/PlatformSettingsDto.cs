namespace Madar.Application.Administration;

public sealed record PlatformSettingsDto(
    Guid AzureSubscriptionId,
    string DevOpsOrganization,
    string ChangedBy,
    DateTimeOffset ChangedAt);
