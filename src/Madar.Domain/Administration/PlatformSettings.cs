namespace Madar.Domain.Administration;

/// <summary>One saved version of the platform settings. Versions are added, never changed, so the history is the audit trail.</summary>
public sealed class PlatformSettings
{
    public const int MaxOrganizationLength = 50;

    private PlatformSettings(
        Guid id,
        Guid azureSubscriptionId,
        string devOpsOrganization,
        string changedBy,
        DateTimeOffset changedAt)
    {
        Id = id;
        AzureSubscriptionId = azureSubscriptionId;
        DevOpsOrganization = devOpsOrganization;
        ChangedBy = changedBy;
        ChangedAt = changedAt;
    }

    public Guid Id { get; }

    public Guid AzureSubscriptionId { get; }

    public string DevOpsOrganization { get; }

    public string ChangedBy { get; }

    public DateTimeOffset ChangedAt { get; }

    public static PlatformSettings Create(
        Guid azureSubscriptionId,
        string devOpsOrganization,
        string changedBy,
        DateTimeOffset changedAt)
    {
        ArgumentOutOfRangeException.ThrowIfEqual(azureSubscriptionId, Guid.Empty);
        ArgumentException.ThrowIfNullOrWhiteSpace(devOpsOrganization);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(devOpsOrganization.Length, MaxOrganizationLength);
        ArgumentException.ThrowIfNullOrWhiteSpace(changedBy);

        return new PlatformSettings(
            Guid.CreateVersion7(changedAt), azureSubscriptionId, devOpsOrganization, changedBy, changedAt);
    }
}
