namespace Madar.Application.DevOps;

public sealed record GeneratedProject(IReadOnlyList<SourceFile> App, IReadOnlyList<SourceFile> GitOps);

public interface ITemplates
{
    GeneratedProject Generate(string slug, string description);
}
