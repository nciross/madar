namespace Madar.Domain.Projects;

/// <summary>
/// The emblems a project can wear. The web app draws each one; a project stores only its name.
/// Choosing among names, rather than accepting a drawing, keeps generated markup out of everyone's
/// browser.
/// </summary>
public static class ProjectLogo
{
    public const int MaxLength = 16;

    /// <summary>For an app nothing describes yet.</summary>
    public const string App = "spark";

    /// <summary>For an agent nothing describes yet.</summary>
    public const string Agent = "robot";

    public static readonly IReadOnlyList<string> All =
    [
        "calendar", "sun", "notes", "document", "receipt", "box", "truck", "car", "badge", "people",
        "chat", "chart", "checklist", "shield", "wrench", "cap", "cart", "mail", "pin", "clock",
        "star", "bulb", "heart", "book", "building", "bell", "search", "spark", "robot",
    ];

    public static bool IsKnown(string? logo) => logo is not null && All.Contains(logo);
}
