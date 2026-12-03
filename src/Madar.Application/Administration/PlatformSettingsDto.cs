namespace Madar.Application.Administration;

public sealed record PlatformSettingsDto(
    Guid AzureSubscriptionId,
    string DevOpsOrganization,
    string? AiEndpoint,
    string? AiDeployment,
    string ChangedBy,
    DateTimeOffset ChangedAt);
