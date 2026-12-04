using Madar.Application.Common;
using Madar.Application.Projects;
using Madar.Domain.Previews;
using Mediator;
using Microsoft.EntityFrameworkCore;

namespace Madar.Application.Previews;

/// <summary>Issues a ticket for the signed-in person to open a project's preview on the preview's own
/// address. Null when they may not see the project. The secret is returned once and never stored.</summary>
public sealed record IssuePreviewTicketCommand(Guid ProjectId) : ICommand<string?>;

public sealed class IssuePreviewTicketHandler(IAppDbContext db, ICurrentUser user, TimeProvider clock)
    : ICommandHandler<IssuePreviewTicketCommand, string?>
{
    public async ValueTask<string?> Handle(IssuePreviewTicketCommand command, CancellationToken cancellationToken)
    {
        var visible = await db.ProjectsVisibleTo(user.Id)
            .AsNoTracking()
            .AnyAsync(project => project.Id == command.ProjectId, cancellationToken);
        if (!visible)
        {
            return null;
        }

        var (ticket, secret) = PreviewTicket.Issue(command.ProjectId, user.Id, clock.GetUtcNow());
        db.PreviewTickets.Add(ticket);
        await db.SaveChangesAsync(cancellationToken);
        return secret;
    }
}

/// <summary>Removes tickets that have expired. Run every hour by the preview worker.</summary>
public sealed record RemoveExpiredTicketsCommand : ICommand<int>;

public sealed class RemoveExpiredTicketsHandler(IAppDbContext db, TimeProvider clock)
    : ICommandHandler<RemoveExpiredTicketsCommand, int>
{
    private const int Batch = 1000;

    public async ValueTask<int> Handle(RemoveExpiredTicketsCommand command, CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        var expired = await db.PreviewTickets
            .Where(ticket => ticket.ExpiresAt <= now)
            .Take(Batch)
            .ToListAsync(cancellationToken);
        db.PreviewTickets.RemoveRange(expired);
        await db.SaveChangesAsync(cancellationToken);
        return expired.Count;
    }
}
