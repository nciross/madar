using Madar.Application.Common;
using Madar.Application.Projects;
using Madar.Domain.Previews;
using Mediator;
using Microsoft.EntityFrameworkCore;

namespace Madar.Application.Previews;

public enum SavedPreviewFile
{
    Screens,
    Picture,
}

/// <param name="Commit">The version the file belongs to, so a browser can keep it until the next one.</param>
public sealed record SavedPreview(Stream Content, string Commit);

/// <summary>The screens bundle or the picture of a project's latest ready merged version. Null when the
/// signed-in user may not see the project, or there is no such file.</summary>
public sealed record GetSavedPreviewQuery(Guid ProjectId, SavedPreviewFile File) : IQuery<SavedPreview?>;

public sealed class GetSavedPreviewHandler(IAppDbContext db, ICurrentUser user, IPreviewStore store)
    : IQueryHandler<GetSavedPreviewQuery, SavedPreview?>
{
    public async ValueTask<SavedPreview?> Handle(GetSavedPreviewQuery query, CancellationToken cancellationToken)
    {
        if (!store.IsAvailable)
        {
            return null;
        }

        var visible = await db.ProjectsVisibleTo(user.Id)
            .AsNoTracking()
            .AnyAsync(project => project.Id == query.ProjectId, cancellationToken);
        if (!visible)
        {
            return null;
        }

        var picture = query.File == SavedPreviewFile.Picture;
        var commit = await db.PreviewVersions
            .AsNoTracking()
            .Where(version => version.ProjectId == query.ProjectId
                && version.Kind == PreviewVersionKind.Merged
                && version.State == PreviewVersionState.Ready
                && (!picture || version.PictureBlob != null))
            .OrderByDescending(version => version.CreatedAt)
            .Select(version => version.Commit)
            .FirstOrDefaultAsync(cancellationToken);
        if (commit is null)
        {
            return null;
        }

        var content = await store.OpenAsync(
            query.ProjectId, commit, picture ? "picture.png" : "screens.js", cancellationToken);
        return content is null ? null : new SavedPreview(content, commit);
    }
}
