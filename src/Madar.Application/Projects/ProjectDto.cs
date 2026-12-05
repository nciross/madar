using Madar.Domain.Projects;

namespace Madar.Application.Projects;

public sealed record ProjectDto(
    Guid Id,
    string Name,
    string Description,
    ProjectKind Kind,
    bool IsMine,
    bool IsFavorite,
    string? OwnerName,
    DateTimeOffset CreatedAt,
    DateTimeOffset? LiveSince,
    string Logo,
    string? Picture = null);
