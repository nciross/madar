using FluentValidation;
using FluentValidation.Results;
using Madar.Application.Common;
using Madar.Application.DevOps;
using Madar.Application.Projects;
using Mediator;
using Microsoft.EntityFrameworkCore;

namespace Madar.Application.Building;

/// <summary>Asks for a version to run in test. Null unless the signed-in user owns the project.</summary>
public sealed record DeployCommand(Guid ProjectId, string Version) : ICommand<PullRequest?>;

public sealed class DeployValidator : AbstractValidator<DeployCommand>
{
    // The version is written into a Bicep file.
    public DeployValidator() =>
        RuleFor(command => command.Version).NotEmpty().MaximumLength(20).Matches(@"\A\d+\.\d+\.\d+\z")
            .WithMessage("A version looks like 0.1.4.");
}

public sealed class DeployHandler(IAppDbContext db, ICurrentUser user, IPipelines pipelines)
    : ICommandHandler<DeployCommand, PullRequest?>
{
    public async ValueTask<PullRequest?> Handle(DeployCommand command, CancellationToken cancellationToken)
    {
        if (!await db.OwnsAsync(command.ProjectId, user, cancellationToken))
        {
            return null;
        }

        var slug = await db.Projects
            .Where(project => project.Id == command.ProjectId)
            .Select(project => project.Slug)
            .SingleAsync(cancellationToken);
        return await pipelines.DeployAsync(slug, command.Version, cancellationToken)
            ?? throw new ValidationException([new ValidationFailure(
                nameof(DeployCommand.Version), "Connect Azure DevOps first. Nothing can be deployed from a local folder.")]);
    }
}
