using Madar.Application.Common;
using Mediator;
using Microsoft.EntityFrameworkCore;

namespace Madar.Application.Previews;

/// <summary>The preview host relayed a request to the project's sandbox: it is in use, so it is not given back.</summary>
public sealed record NotePreviewUseCommand(Guid ProjectId) : ICommand;

public sealed class NotePreviewUseHandler(IAppDbContext db, TimeProvider clock) : ICommandHandler<NotePreviewUseCommand>
{
    public async ValueTask<Unit> Handle(NotePreviewUseCommand command, CancellationToken cancellationToken)
    {
        var session = await db.PreviewSessions.FirstOrDefaultAsync(saved => saved.ProjectId == command.ProjectId, cancellationToken);
        if (session?.Used(clock.GetUtcNow()) == true)
        {
            await db.SaveChangesAsync(cancellationToken);
        }

        return Unit.Value;
    }
}
