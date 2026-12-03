using System.IO.Compression;
using System.Text;
using System.Text.RegularExpressions;
using Madar.Application.DevOps;

namespace Madar.Infrastructure.Templates;

/// <summary>
/// Applies the embedded, versioned template. The naming rules repeat those in the template's template.json,
/// because the production image has no .NET SDK to run "dotnet new" with.
/// </summary>
public sealed partial class TemplateGenerator : ITemplates
{
    private const string Resource = "Madar.Infrastructure.Templates.madar-template-0.4.1.zip";
    private const string TargetEnvironment = "test";

    public GeneratedProject Generate(string slug, string description)
    {
        var replacements = new (string From, string To)[]
        {
            ("madar_app_schema", SchemaName(slug)),
            ("madar-app-resource", ResourceName(slug)),
            ("madar-target-env", TargetEnvironment),
            ("MADAR_APP_DESCRIPTION", description),
            ("MadarApp", CodeName(slug)),
        };

        using var stream = typeof(TemplateGenerator).Assembly.GetManifestResourceStream(Resource)
            ?? throw new InvalidOperationException("The application template is missing.");
        using var zip = new ZipArchive(stream, ZipArchiveMode.Read);
        return new GeneratedProject(Read(zip, "app/", replacements), Read(zip, "gitops/", replacements));
    }

    private static List<SourceFile> Read(ZipArchive zip, string folder, (string From, string To)[] replacements)
    {
        var files = new List<SourceFile>();
        foreach (var entry in zip.Entries)
        {
            var path = entry.FullName;
            if (!path.StartsWith(folder, StringComparison.Ordinal)
                || path.EndsWith('/')
                || path.StartsWith($"{folder}.template.config/", StringComparison.Ordinal))
            {
                continue;
            }

            using var reader = new StreamReader(entry.Open(), Encoding.UTF8);
            files.Add(new SourceFile(Apply(path[folder.Length..], replacements), Apply(reader.ReadToEnd(), replacements)));
        }

        return files;
    }

    // One pass, so text inserted by one replacement is never replaced again.
    private static string Apply(string text, (string From, string To)[] replacements) =>
        Placeholders().Replace(text, match => Array.Find(replacements, pair => pair.From == match.Value).To);

    private static string CodeName(string name)
    {
        var code = NotAlphanumeric().Replace(char.ToUpperInvariant(name[0]) + name[1..], string.Empty);
        return char.IsAsciiLetter(code[0]) ? code : $"App{code}";
    }

    private static string SchemaName(string slug) => slug.Replace('-', '_');

    private static string ResourceName(string slug) => slug;

    [GeneratedRegex("madar_app_schema|madar-app-resource|madar-target-env|MADAR_APP_DESCRIPTION|MadarApp")]
    private static partial Regex Placeholders();

    [GeneratedRegex("[^A-Za-z0-9]+")]
    private static partial Regex NotAlphanumeric();
}
