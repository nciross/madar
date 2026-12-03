using FluentValidation;
using FluentValidation.Results;
using Madar.Application.Common;
using Madar.Application.Projects;
using Madar.Domain.Building;
using Mediator;
using Microsoft.EntityFrameworkCore;

namespace Madar.Application.Building;

public sealed record MessageDto(Guid Id, MessageAuthor Author, string Text, DateTimeOffset CreatedAt);

public sealed record RunDto(
    Guid Id,
    BuildStatus Status,
    string Step,
    string? Error,
    int InputTokens,
    int OutputTokens,
    DateTimeOffset CreatedAt);

public sealed record ConversationDto(IReadOnlyList<MessageDto> Messages, RunDto? Run);

public sealed record GetConversationQuery(Guid ProjectId) : IQuery<ConversationDto?>;

/// <summary>Asks the builder for something. False unless the signed-in user owns the project.</summary>
public sealed record SendMessageCommand(Guid ProjectId, string Text) : ICommand<bool>;

public sealed record CancelRunCommand(Guid ProjectId) : ICommand<bool>;

public sealed class SendMessageValidator : AbstractValidator<SendMessageCommand>
{
    public SendMessageValidator() =>
        RuleFor(command => command.Text).NotEmpty().MaximumLength(BuildMessage.MaxTextLength);
}

public sealed class GetConversationHandler(IAppDbContext db, ICurrentUser user)
    : IQueryHandler<GetConversationQuery, ConversationDto?>
{
    private const int PageSize = 200;

    public async ValueTask<ConversationDto?> Handle(GetConversationQuery query, CancellationToken cancellationToken)
    {
        if (!await db.ProjectsVisibleTo(user.Id).AnyAsync(project => project.Id == query.ProjectId, cancellationToken))
        {
            return null;
        }

        // The run first: when it says finished, every message it wrote is already there.
        var run = await db.BuildRuns
            .AsNoTracking()
            .Where(saved => saved.ProjectId == query.ProjectId)
            .OrderByDescending(saved => saved.CreatedAt)
            .Select(saved => new RunDto(
                saved.Id, saved.Status, saved.Step, saved.Error, saved.InputTokens, saved.OutputTokens, saved.CreatedAt))
            .FirstOrDefaultAsync(cancellationToken);
        var messages = await db.BuildMessages
            .AsNoTracking()
            .Where(message => message.ProjectId == query.ProjectId)
            .OrderByDescending(message => message.CreatedAt)
            .Take(PageSize)
            .Select(message => new MessageDto(message.Id, message.Author, message.Text, message.CreatedAt))
            .ToListAsync(cancellationToken);
        messages.Reverse();
        return new ConversationDto(messages, run);
    }
}

public sealed class SendMessageHandler(IAppDbContext db, ICurrentUser user, TimeProvider clock)
    : ICommandHandler<SendMessageCommand, bool>
{
    private const int DailyLimit = 50;
    private const string Busy = "The builder is still working. Wait for it, or stop it first.";

    public async ValueTask<bool> Handle(SendMessageCommand command, CancellationToken cancellationToken)
    {
        if (!await db.OwnsAsync(command.ProjectId, user, cancellationToken))
        {
            return false;
        }

        var active = await db.BuildRuns.AnyAsync(
            run => run.ProjectId == command.ProjectId
                && (run.Status == BuildStatus.Queued || run.Status == BuildStatus.Running),
            cancellationToken);
        if (active)
        {
            throw Invalid(Busy);
        }

        var now = clock.GetUtcNow();
        var since = now.AddDays(-1);
        var userId = user.Id;
        var today = await db.BuildRuns.CountAsync(
            run => run.RequestedBy == userId && run.CreatedAt > since, cancellationToken);
        if (today >= DailyLimit)
        {
            throw Invalid("You have reached today's limit of requests to the builder.");
        }

        db.BuildMessages.Add(BuildMessage.Create(command.ProjectId, MessageAuthor.Person, command.Text, now));
        db.BuildRuns.Add(BuildRun.Create(command.ProjectId, userId, now));
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException)
        {
            // Two messages arrived together; the database keeps one active run.
            throw Invalid(Busy);
        }

        return true;
    }

    private static ValidationException Invalid(string message) =>
        new([new ValidationFailure(nameof(SendMessageCommand.Text), message)]);
}

public sealed class CancelRunHandler(IAppDbContext db, ICurrentUser user) : ICommandHandler<CancelRunCommand, bool>
{
    private const int Attempts = 3;

    public async ValueTask<bool> Handle(CancelRunCommand command, CancellationToken cancellationToken)
    {
        if (!await db.OwnsAsync(command.ProjectId, user, cancellationToken))
        {
            return false;
        }

        for (var attempt = 0; attempt < Attempts; attempt++)
        {
            var run = await db.BuildRuns.SingleOrDefaultAsync(
                saved => saved.ProjectId == command.ProjectId
                    && (saved.Status == BuildStatus.Queued || saved.Status == BuildStatus.Running),
                cancellationToken);
            if (run is null)
            {
                return false;
            }

            run.RequestCancel();
            try
            {
                await db.SaveChangesAsync(cancellationToken);
                return true;
            }
            catch (DbUpdateConcurrencyException exception)
            {
                foreach (var entry in exception.Entries)
                {
                    await entry.ReloadAsync(cancellationToken);
                }
            }
        }

        return false;
    }
}
