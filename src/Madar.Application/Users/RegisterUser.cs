using Madar.Application.Common;
using Madar.Domain.Users;
using Mediator;
using Microsoft.EntityFrameworkCore;

namespace Madar.Application.Users;

/// <summary>Records the signed-in user, or refreshes their name and email.</summary>
public sealed record RegisterUserCommand : ICommand;

public sealed class RegisterUserHandler(IAppDbContext db, ICurrentUser user) : ICommandHandler<RegisterUserCommand>
{
    public async ValueTask<Unit> Handle(RegisterUserCommand command, CancellationToken cancellationToken)
    {
        var userId = user.Id;
        var account = await db.Users.SingleOrDefaultAsync(saved => saved.Id == userId, cancellationToken);
        if (account is null)
        {
            db.Users.Add(UserAccount.Create(userId, user.Email, user.Name));
        }
        else
        {
            account.Update(user.Email, user.Name);
        }

        await db.SaveChangesAsync(cancellationToken);
        return Unit.Value;
    }
}
