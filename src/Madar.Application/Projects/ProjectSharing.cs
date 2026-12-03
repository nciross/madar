using FluentValidation;
using FluentValidation.Results;
using Madar.Application.Common;
using Madar.Domain.Projects;
using Madar.Domain.Users;
using Mediator;
using Microsoft.EntityFrameworkCore;

namespace Madar.Application.Projects;

public sealed record ProjectShareDto(string UserId, string Name, string Email);

// Only the owner manages sharing. For anyone else the project does not exist: the result is null or false.

public sealed record ListProjectSharesQuery(Guid ProjectId) : IQuery<IReadOnlyList<ProjectShareDto>?>;

public sealed record ShareProjectCommand(Guid ProjectId, string Email) : ICommand<ProjectShareDto?>;

public sealed record UnshareProjectCommand(Guid ProjectId, string UserId) : ICommand<bool>;

public sealed class ShareProjectValidator : AbstractValidator<ShareProjectCommand>
{
    public ShareProjectValidator() =>
        RuleFor(command => command.Email).NotEmpty().MaximumLength(320).EmailAddress();
}

public sealed class ListProjectSharesHandler(IAppDbContext db, ICurrentUser user)
    : IQueryHandler<ListProjectSharesQuery, IReadOnlyList<ProjectShareDto>?>
{
    private const int PageSize = 200;

    public async ValueTask<IReadOnlyList<ProjectShareDto>?> Handle(
        ListProjectSharesQuery query,
        CancellationToken cancellationToken) =>
        !await db.OwnsAsync(query.ProjectId, user, cancellationToken)
            ? null
            : await db.ProjectShares
                .AsNoTracking()
                .Where(share => share.ProjectId == query.ProjectId)
                .Join(db.Users, share => share.UserId, person => person.Id, (_, person) => person)
                .OrderBy(person => person.Name)
                .Take(PageSize)
                .Select(person => new ProjectShareDto(person.Id, person.Name, person.Email))
                .ToListAsync(cancellationToken);
}

public sealed class ShareProjectHandler(IAppDbContext db, ICurrentUser user, TimeProvider clock)
    : ICommandHandler<ShareProjectCommand, ProjectShareDto?>
{
    public async ValueTask<ProjectShareDto?> Handle(ShareProjectCommand command, CancellationToken cancellationToken)
    {
        if (!await db.OwnsAsync(command.ProjectId, user, cancellationToken))
        {
            return null;
        }

        var email = UserAccount.Normalize(command.Email);
        var people = await db.Users.AsNoTracking()
            .Where(person => person.Email == email)
            .Take(2)
            .ToListAsync(cancellationToken);
        if (people is not [var colleague])
        {
            throw Invalid("This person has not signed in to Madar yet.");
        }

        if (colleague.Id == user.Id)
        {
            throw Invalid("This project is already yours.");
        }

        var shared = await db.ProjectShares.AnyAsync(
            share => share.ProjectId == command.ProjectId && share.UserId == colleague.Id, cancellationToken);
        if (!shared)
        {
            db.ProjectShares.Add(new ProjectShare(command.ProjectId, colleague.Id, clock.GetUtcNow()));
            await db.SaveChangesAsync(cancellationToken);
        }

        return new ProjectShareDto(colleague.Id, colleague.Name, colleague.Email);
    }

    private static ValidationException Invalid(string message) =>
        new([new ValidationFailure(nameof(ShareProjectCommand.Email), message)]);
}

public sealed class UnshareProjectHandler(IAppDbContext db, ICurrentUser user)
    : ICommandHandler<UnshareProjectCommand, bool>
{
    public async ValueTask<bool> Handle(UnshareProjectCommand command, CancellationToken cancellationToken)
    {
        if (!await db.OwnsAsync(command.ProjectId, user, cancellationToken))
        {
            return false;
        }

        var share = await db.ProjectShares.SingleOrDefaultAsync(
            saved => saved.ProjectId == command.ProjectId && saved.UserId == command.UserId, cancellationToken);
        if (share is null)
        {
            return false;
        }

        db.ProjectShares.Remove(share);
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}
