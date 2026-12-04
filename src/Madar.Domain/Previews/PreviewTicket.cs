using System.Security.Cryptography;
using System.Text;

namespace Madar.Domain.Previews;

/// <summary>
/// Lets one person open one project's preview on the preview's own web address, for a short time. The
/// ticket itself is 256 random bits handed to that person once; only its SHA-256 hash is kept, so the
/// database never holds anything that opens a preview.
/// </summary>
public sealed class PreviewTicket
{
    public const int HashLength = 32;
    public const int MaxUserIdLength = 64;
    public static readonly TimeSpan Lifetime = TimeSpan.FromMinutes(30);

    private PreviewTicket(byte[] hash, Guid projectId, string userId, DateTimeOffset expiresAt)
    {
        Hash = hash;
        ProjectId = projectId;
        UserId = userId;
        ExpiresAt = expiresAt;
    }

    public byte[] Hash { get; }

    public Guid ProjectId { get; }

    public string UserId { get; }

    public DateTimeOffset ExpiresAt { get; }

    /// <summary>A new ticket, and the secret to hand to the person; the secret is not kept.</summary>
    public static (PreviewTicket Ticket, string Secret) Issue(Guid projectId, string userId, DateTimeOffset now)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(userId);
        if (userId.Length > MaxUserIdLength)
        {
            throw new ArgumentException($"A user id has at most {MaxUserIdLength} characters.", nameof(userId));
        }

        var secret = Base64Url(RandomNumberGenerator.GetBytes(32));
        return (new PreviewTicket(HashOf(secret), projectId, userId, now + Lifetime), secret);
    }

    public static byte[] HashOf(string secret) => SHA256.HashData(Encoding.UTF8.GetBytes(secret));

    public bool IsValidAt(DateTimeOffset now) => now < ExpiresAt;

    private static string Base64Url(byte[] bytes) =>
        Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');
}
