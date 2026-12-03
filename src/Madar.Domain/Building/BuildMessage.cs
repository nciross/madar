namespace Madar.Domain.Building;

public enum MessageAuthor
{
    Person,
    Builder,
}

/// <summary>One line of the conversation about a project.</summary>
public sealed class BuildMessage(Guid id, Guid projectId, MessageAuthor author, string text, DateTimeOffset createdAt)
{
    public const int MaxTextLength = 4000;

    public Guid Id { get; } = id;

    public Guid ProjectId { get; } = projectId;

    public MessageAuthor Author { get; } = author;

    public string Text { get; } = text;

    public DateTimeOffset CreatedAt { get; } = createdAt;

    public static BuildMessage Create(Guid projectId, MessageAuthor author, string text, DateTimeOffset now)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(text);
        return new BuildMessage(
            Guid.CreateVersion7(now),
            projectId,
            author,
            text.Length > MaxTextLength ? text[..MaxTextLength] : text,
            now);
    }
}
