namespace Madar.Application.Common;

public interface ICurrentUser
{
    /// <summary>Stable identifier of the signed-in user. Never taken from request input.</summary>
    string Id { get; }

    /// <summary>For display and for finding people. Access is never decided on it.</summary>
    string Email { get; }

    string Name { get; }
}
