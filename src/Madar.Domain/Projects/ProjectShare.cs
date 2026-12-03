namespace Madar.Domain.Projects;

/// <summary>Lets one person see a project they do not own.</summary>
public sealed class ProjectShare(Guid projectId, string userId, DateTimeOffset sharedAt)
{
    public Guid ProjectId { get; } = projectId;

    public string UserId { get; } = userId;

    public DateTimeOffset SharedAt { get; } = sharedAt;
}
