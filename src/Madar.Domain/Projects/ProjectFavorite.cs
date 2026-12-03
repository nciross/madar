namespace Madar.Domain.Projects;

/// <summary>One person's bookmark on a project. It gives no access.</summary>
public sealed class ProjectFavorite(Guid projectId, string userId)
{
    public Guid ProjectId { get; } = projectId;

    public string UserId { get; } = userId;
}
