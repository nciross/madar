using FluentValidation;
using Madar.Application.Common;
using Madar.Domain.Projects;
using Mediator;
using Microsoft.EntityFrameworkCore;

namespace Madar.Application.Projects;

public sealed record CreateProjectCommand(string Name, string Description, ProjectKind Kind) : ICommand<ProjectDto>;

public sealed class CreateProjectValidator : AbstractValidator<CreateProjectCommand>
{
    public CreateProjectValidator()
    {
        RuleFor(command => command.Name).NotEmpty().MaximumLength(Project.MaxNameLength);
        RuleFor(command => command.Description).NotEmpty().MaximumLength(Project.MaxDescriptionLength);
        RuleFor(command => command.Kind).IsInEnum();
    }
}

public sealed class CreateProjectHandler(IAppDbContext db, ICurrentUser user, TimeProvider clock, ILogoChooser logos)
    : ICommandHandler<CreateProjectCommand, ProjectDto>
{
    public async ValueTask<ProjectDto> Handle(CreateProjectCommand command, CancellationToken cancellationToken)
    {
        var slug = Slug.From(command.Name);
        var taken = await db.Projects
            .Where(saved => saved.Slug.StartsWith(slug))
            .Select(saved => saved.Slug)
            .ToHashSetAsync(cancellationToken);
        var project = Project.Create(
            Slug.MakeUnique(slug, taken), command.Name, command.Description, command.Kind, user.Id, clock.GetUtcNow());
        project.ChooseLogo(await logos.ChooseAsync(command.Name, command.Description, command.Kind, cancellationToken));
        db.Projects.Add(project);
        await db.SaveChangesAsync(cancellationToken);
        return new ProjectDto(
            project.Id, project.Name, project.Description, project.Kind, IsMine: true, IsFavorite: false, user.Name, project.CreatedAt, project.LiveSince,
            project.Logo!);
    }
}
