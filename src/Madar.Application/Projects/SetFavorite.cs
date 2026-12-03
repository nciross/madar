using Madar.Application.Common;
using Madar.Domain.Projects;
using Mediator;
using Microsoft.EntityFrameworkCore;

namespace Madar.Application.Projects;

/// <summary>Adds or removes the signed-in user's bookmark. False when they cannot see the project.</summary>
public sealed record SetFavoriteCommand(Guid ProjectId, bool IsFavorite) : ICommand<bool>;

public sealed class SetFavoriteHandler(IAppDbContext db, ICurrentUser user) : ICommandHandler<SetFavoriteCommand, bool>
{
    public async ValueTask<bool> Handle(SetFavoriteCommand command, CancellationToken cancellationToken)
    {
        var userId = user.Id;
        if (!await db.ProjectsVisibleTo(userId).AnyAsync(project => project.Id == command.ProjectId, cancellationToken))
        {
            return false;
        }

        var favorite = await db.ProjectFavorites.SingleOrDefaultAsync(
            saved => saved.ProjectId == command.ProjectId && saved.UserId == userId, cancellationToken);
        if (command.IsFavorite && favorite is null)
        {
            db.ProjectFavorites.Add(new ProjectFavorite(command.ProjectId, userId));
        }
        else if (!command.IsFavorite && favorite is not null)
        {
            db.ProjectFavorites.Remove(favorite);
        }

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}
