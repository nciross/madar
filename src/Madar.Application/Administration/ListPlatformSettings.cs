using Madar.Application.Common;
using Mediator;
using Microsoft.EntityFrameworkCore;

namespace Madar.Application.Administration;

/// <summary>Saved settings, newest first. The first one is in force.</summary>
public sealed record ListPlatformSettingsQuery : IQuery<IReadOnlyList<PlatformSettingsDto>>;

public sealed class ListPlatformSettingsHandler(IAppDbContext db)
    : IQueryHandler<ListPlatformSettingsQuery, IReadOnlyList<PlatformSettingsDto>>
{
    private const int PageSize = 20;

    public async ValueTask<IReadOnlyList<PlatformSettingsDto>> Handle(
        ListPlatformSettingsQuery query,
        CancellationToken cancellationToken) =>
        await db.PlatformSettings
            .AsNoTracking()
            .OrderByDescending(settings => settings.ChangedAt)
            .Take(PageSize)
            .Select(settings => new PlatformSettingsDto(
                settings.AzureSubscriptionId,
                settings.DevOpsOrganization,
                settings.AiEndpoint,
                settings.AiDeployment,
                settings.ChangedBy,
                settings.ChangedAt))
            .ToListAsync(cancellationToken);
}
