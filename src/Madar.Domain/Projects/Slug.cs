using System.Text.RegularExpressions;

namespace Madar.Domain.Projects;

/// <summary>The technical name of a project, from which repository, schema and resource names are derived.</summary>
public static partial class Slug
{
    private const int MaxBaseLength = 15;

    public static string From(string name)
    {
        var slug = Separators().Replace(name.ToLowerInvariant(), "-").Trim('-');
        if (slug.Length == 0 || !char.IsAsciiLetter(slug[0]))
        {
            slug = $"app-{slug}".TrimEnd('-');
        }

        return slug.Length > MaxBaseLength ? slug[..MaxBaseLength].TrimEnd('-') : slug;
    }

    /// <summary>The first free variant. The room left for the number keeps every derived name intact.</summary>
    public static string MakeUnique(string slug, IReadOnlySet<string> taken)
    {
        var candidate = slug;
        for (var number = 2; taken.Contains(candidate); number++)
        {
            candidate = $"{slug}-{number}";
        }

        return candidate;
    }

    [GeneratedRegex("[^a-z0-9]+")]
    private static partial Regex Separators();
}
