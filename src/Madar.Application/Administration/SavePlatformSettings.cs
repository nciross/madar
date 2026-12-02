using FluentValidation;
using Madar.Application.Common;
using Madar.Domain.Administration;
using Mediator;

namespace Madar.Application.Administration;

public sealed record SavePlatformSettingsCommand(Guid AzureSubscriptionId, string DevOpsOrganization)
    : ICommand<PlatformSettingsDto>;

public sealed class SavePlatformSettingsValidator : AbstractValidator<SavePlatformSettingsCommand>
{
    public SavePlatformSettingsValidator()
    {
        RuleFor(command => command.AzureSubscriptionId).NotEmpty();

        // The name becomes part of Azure DevOps URLs, so nothing else may get through.
        RuleFor(command => command.DevOpsOrganization)
            .NotEmpty()
            .MaximumLength(PlatformSettings.MaxOrganizationLength)
            .Matches(@"\A[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\z")
            .WithMessage("Enter the organization name only: letters, digits and hyphens.");
    }
}

public sealed class SavePlatformSettingsHandler(IAppDbContext db, ICurrentUser user, TimeProvider clock)
    : ICommandHandler<SavePlatformSettingsCommand, PlatformSettingsDto>
{
    public async ValueTask<PlatformSettingsDto> Handle(
        SavePlatformSettingsCommand command,
        CancellationToken cancellationToken)
    {
        var settings = PlatformSettings.Create(
            command.AzureSubscriptionId, command.DevOpsOrganization, user.Id, clock.GetUtcNow());
        db.PlatformSettings.Add(settings);
        await db.SaveChangesAsync(cancellationToken);
        return new PlatformSettingsDto(
            settings.AzureSubscriptionId, settings.DevOpsOrganization, settings.ChangedBy, settings.ChangedAt);
    }
}
