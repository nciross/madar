using FluentValidation;
using Madar.Application.Common;
using Madar.Domain.Administration;
using Mediator;

namespace Madar.Application.Administration;

public sealed record SavePlatformSettingsCommand(
    Guid AzureSubscriptionId,
    string DevOpsOrganization,
    string? AiEndpoint = null,
    string? AiDeployment = null) : ICommand<PlatformSettingsDto>;

public sealed class SavePlatformSettingsValidator : AbstractValidator<SavePlatformSettingsCommand>
{
    private const int MaxAiLength = 200;

    private static readonly string[] AiHosts =
        [".openai.azure.com", ".cognitiveservices.azure.com", ".services.ai.azure.com"];

    public SavePlatformSettingsValidator()
    {
        RuleFor(command => command.AzureSubscriptionId).NotEmpty();

        // The name becomes part of Azure DevOps URLs, so nothing else may get through.
        RuleFor(command => command.DevOpsOrganization)
            .NotEmpty()
            .MaximumLength(PlatformSettings.MaxOrganizationLength)
            .Matches(@"\A[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\z")
            .WithMessage("Enter the organization name only: letters, digits and hyphens.");

        // Madar sends its access token to this address, so it must be an Azure AI resource.
        RuleFor(command => command.AiEndpoint)
            .MaximumLength(MaxAiLength)
            .Must(IsAzureAi)
            .When(command => !string.IsNullOrEmpty(command.AiEndpoint))
            .WithMessage("Enter the address of an Azure AI Foundry resource, such as https://name.openai.azure.com.");
        RuleFor(command => command.AiDeployment)
            .NotEmpty()
            .MaximumLength(64)
            .Matches(@"\A[A-Za-z0-9._-]+\z")
            .When(command => !string.IsNullOrEmpty(command.AiEndpoint))
            .WithMessage("Enter the name of the model deployment.");
    }

    private static bool IsAzureAi(string? address) =>
        Uri.TryCreate(address, UriKind.Absolute, out var uri)
        && uri.Scheme == Uri.UriSchemeHttps
        && uri.IsDefaultPort
        && uri.UserInfo.Length == 0
        && uri.PathAndQuery == "/"
        && Array.Exists(AiHosts, host => uri.Host.EndsWith(host, StringComparison.OrdinalIgnoreCase));
}

public sealed class SavePlatformSettingsHandler(IAppDbContext db, ICurrentUser user, TimeProvider clock)
    : ICommandHandler<SavePlatformSettingsCommand, PlatformSettingsDto>
{
    public async ValueTask<PlatformSettingsDto> Handle(
        SavePlatformSettingsCommand command,
        CancellationToken cancellationToken)
    {
        var connected = !string.IsNullOrEmpty(command.AiEndpoint);
        var settings = PlatformSettings.Create(
            command.AzureSubscriptionId,
            command.DevOpsOrganization,
            connected ? command.AiEndpoint : null,
            connected ? command.AiDeployment : null,
            user.Id,
            clock.GetUtcNow());
        db.PlatformSettings.Add(settings);
        await db.SaveChangesAsync(cancellationToken);
        return new PlatformSettingsDto(
            settings.AzureSubscriptionId,
            settings.DevOpsOrganization,
            settings.AiEndpoint,
            settings.AiDeployment,
            settings.ChangedBy,
            settings.ChangedAt);
    }
}
