using Madar.Application.Common;
using Mediator;
using Microsoft.EntityFrameworkCore;

namespace Madar.Application.Projects;

/// <summary>Moves a project between in progress and live. False unless the signed-in user owns it.</summary>
public sealed record SetProjectLiveCommand(Guid ProjectId, bool IsLive) : ICommand<bool>;

public sealed class SetProjectLiveHandler(IAppDbContext db, ICurrentUser user, TimeProvider clock)
    : ICommandHandler<SetProjectLiveCommand, bool>
{
    public async ValueTask<bool> Handle(SetProjectLiveCommand command, CancellationToken cancellationToken)
    {
        var userId = user.Id;
        var project = await db.Projects.SingleOrDefaultAsync(
            saved => saved.Id == command.ProjectId && saved.OwnerId == userId, cancellationToken);
        if (project is null)
        {
            return false;
        }

        if (command.IsLive)
        {
            project.MarkLive(clock.GetUtcNow());
        }
        else
        {
            project.MarkInProgress();
        }

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}
