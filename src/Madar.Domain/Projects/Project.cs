namespace Madar.Domain.Projects;

public enum ProjectKind
{
    App,
    Agent,
}

/// <summary>An app or an agent, from idea onward. Each one is a star in the galaxy.</summary>
public sealed class Project
{
    public const int MaxNameLength = 60;
    public const int MaxDescriptionLength = 500;

    private Project(Guid id, string slug, string name, string description, ProjectKind kind, string ownerId, DateTimeOffset createdAt)
    {
        Id = id;
        Slug = slug;
        Name = name;
        Description = description;
        Kind = kind;
        OwnerId = ownerId;
        CreatedAt = createdAt;
    }

    public Guid Id { get; }

    /// <summary>Unique technical name. Never changes.</summary>
    public string Slug { get; }

    public string Name { get; }

    public string Description { get; }

    public ProjectKind Kind { get; }

    public string OwnerId { get; }

    public DateTimeOffset CreatedAt { get; }

    /// <summary>One of <see cref="ProjectLogo.All"/>, chosen from the description. Null before it was chosen.</summary>
    public string? Logo { get; private set; }

    public void ChooseLogo(string logo)
    {
        if (!ProjectLogo.IsKnown(logo))
        {
            throw new ArgumentException($"Unknown logo: {logo}.", nameof(logo));
        }

        Logo = logo;
    }

    /// <summary>When the project went live. Null while it is in progress.</summary>
    public DateTimeOffset? LiveSince { get; private set; }

    public void MarkLive(DateTimeOffset at) => LiveSince ??= at;

    public void MarkInProgress() => LiveSince = null;

    public static Project Create(
        string slug,
        string name,
        string description,
        ProjectKind kind,
        string ownerId,
        DateTimeOffset createdAt)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(slug);
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(name.Length, MaxNameLength);
        ArgumentException.ThrowIfNullOrWhiteSpace(description);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(description.Length, MaxDescriptionLength);
        ArgumentException.ThrowIfNullOrWhiteSpace(ownerId);

        return new Project(Guid.CreateVersion7(createdAt), slug, name, description, kind, ownerId, createdAt);
    }
}
