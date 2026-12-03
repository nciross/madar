namespace Madar.Domain.Users;

/// <summary>Someone who has signed in, so that projects can be shared with them by email.</summary>
public sealed class UserAccount
{
    private UserAccount(string id, string email, string name)
    {
        Id = id;
        Email = email;
        Name = name;
    }

    /// <summary>Entra object identifier. Access is always decided on this, never on the email.</summary>
    public string Id { get; }

    public string Email { get; private set; }

    public string Name { get; private set; }

    public static UserAccount Create(string id, string email, string name)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(id);
        var account = new UserAccount(id, string.Empty, string.Empty);
        account.Update(email, name);
        return account;
    }

    public void Update(string email, string name)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(email);
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        Email = Normalize(email);
        Name = name;
    }

    public static string Normalize(string email) => email.Trim().ToLowerInvariant();
}
