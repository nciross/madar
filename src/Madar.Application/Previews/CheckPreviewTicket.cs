using Madar.Application.Common;
using Madar.Application.Projects;
using Madar.Domain.Previews;
using Mediator;
using Microsoft.EntityFrameworkCore;

namespace Madar.Application.Previews;

/// <summary>
/// The project a preview ticket opens, or null when the ticket is unknown, expired, or its person may no
/// longer see the project. The person is the one the ticket was issued to by <see cref="IssuePreviewTicketCommand"/>,
/// taken then from the signed-in user, never from the request that presents the ticket.
/// </summary>
public sealed record CheckPreviewTicketQuery(string Secret) : IQuery<Guid?>;

public sealed class CheckPreviewTicketHandler(IAppDbContext db, TimeProvider clock)
    : IQueryHandler<CheckPreviewTicketQuery, Guid?>
{
    private const int MaxSecretLength = 64;

    public async ValueTask<Guid?> Handle(CheckPreviewTicketQuery query, CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(query.Secret) || query.Secret.Length > MaxSecretLength)
        {
            return null;
        }

        var hash = PreviewTicket.HashOf(query.Secret);
        var ticket = await db.PreviewTickets
            .AsNoTracking()
            .Where(saved => saved.Hash == hash)
            .Select(saved => new { saved.ProjectId, saved.UserId, saved.ExpiresAt })
            .SingleOrDefaultAsync(cancellationToken);
        if (ticket is null || clock.GetUtcNow() >= ticket.ExpiresAt)
        {
            return null;
        }

        var visible = await db.ProjectsVisibleTo(ticket.UserId)
            .AsNoTracking()
            .AnyAsync(project => project.Id == ticket.ProjectId, cancellationToken);
        return visible ? ticket.ProjectId : null;
    }
}
