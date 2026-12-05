using System.Text.RegularExpressions;
using Madar.Application.DevOps;

namespace Madar.Application.Building;

/// <summary>
/// What the builder may write, whatever it was asked. Application source and tests only: never pipelines,
/// infrastructure, dependencies, project files, agent instructions, sign-in or the tests that guard security.
/// </summary>
public static partial class ChangePolicy
{
    public const int MaxChanges = 40;
    public const int MaxContentLength = 100_000;

    private static readonly string[] Forbidden =
        ["AllowAnonymous", "dangerouslySetInnerHTML", "FromSqlRaw", "ExecuteSqlRaw", "Process.Start"];

    public static bool MayWrite(string path) =>
        Allowed().IsMatch(path)
        && !path.Contains("..", StringComparison.Ordinal)
        && !Protected().IsMatch(path);

    public static IReadOnlyList<string> Check(IReadOnlyList<FileChange> changes)
    {
        var problems = new List<string>();
        if (changes.Count is 0 or > MaxChanges)
        {
            problems.Add($"Between 1 and {MaxChanges} files must change.");
        }

        foreach (var change in changes)
        {
            if (!MayWrite(change.Path))
            {
                problems.Add($"{change.Path} may not be changed.");
            }
            else if (change.Content?.Length > MaxContentLength)
            {
                problems.Add($"{change.Path} is too long.");
            }

            foreach (var word in Forbidden)
            {
                if (change.Content?.Contains(word, StringComparison.Ordinal) == true)
                {
                    problems.Add($"{change.Path} may not use {word}.");
                }
            }
        }

        if (changes.Select(change => change.Path).Distinct(StringComparer.OrdinalIgnoreCase).Count() != changes.Count)
        {
            problems.Add("A file is listed twice.");
        }

        return problems;
    }

    [GeneratedRegex(
        @"\A(?:src/[A-Za-z0-9]+\.(?:Domain|Application|Infrastructure)/(?:[A-Za-z0-9_]+/)*[A-Za-z0-9_]+\.cs"
        + @"|src/[A-Za-z0-9]+\.Api/Endpoints/[A-Za-z0-9_]+\.cs"
        // The preview's made-up sample data; never the preview host's sign-in or start-up.
        + @"|src/[A-Za-z0-9]+\.PreviewHost/SampleData/[A-Za-z0-9_]+\.cs"
        + @"|src/web/src/(?:[A-Za-z0-9_-]+/)*[A-Za-z0-9_.-]+\.(?:tsx?|css)"
        + @"|tests/[A-Za-z0-9]+\.Tests/[A-Za-z0-9_]+\.cs)\z")]
    private static partial Regex Allowed();

    [GeneratedRegex(
        @"/(?:DependencyInjection|ValidationBehavior|ICurrentUser|ClientConfigEndpoint|SecurityTests|ArchitectureTests|TestApp)\.cs\z"
        + @"|/Migrations/|\Asrc/web/src/main\.tsx\z|\Asrc/web/src/app/(?:auth|api)\.ts\z",
        RegexOptions.IgnoreCase)]
    private static partial Regex Protected();
}
