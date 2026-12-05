using System.IO.Compression;
using Madar.Application.Common;
using Madar.Application.DevOps;
using Madar.Domain.Previews;
using Mediator;
using Microsoft.EntityFrameworkCore;

namespace Madar.Application.Previews;

/// <summary>
/// Saves the versions waiting for their pipeline: downloads the "preview" artifact the app's pipeline
/// published for the commit, keeps its screens bundle, picture and server package, and marks the version
/// ready; gives up after 30 minutes. Keeps the three newest merged versions of each project. Run by the
/// preview worker; answers how many versions changed.
/// </summary>
public sealed record SavePendingPreviewsCommand : ICommand<int>;

public sealed class SavePendingPreviewsHandler(
    IAppDbContext db,
    IPipelines pipelines,
    IPreviewStore store,
    TimeProvider clock) : ICommandHandler<SavePendingPreviewsCommand, int>
{
    public const string Artifact = "preview";
    private const int Batch = 10;
    private const long MaxArtifactBytes = 150L * 1024 * 1024;

    private static readonly Dictionary<string, long> Limits = new(StringComparer.Ordinal)
    {
        ["screens.js"] = 10L * 1024 * 1024,
        ["picture.png"] = 5L * 1024 * 1024,
        ["server.zip"] = 100L * 1024 * 1024, // what the session runner accepts
    };

    public async ValueTask<int> Handle(SavePendingPreviewsCommand command, CancellationToken cancellationToken)
    {
        if (!store.IsAvailable)
        {
            return 0;
        }

        var pending = await db.PreviewVersions
            .Where(version => version.State == PreviewVersionState.Pending)
            .OrderBy(version => version.CreatedAt)
            .Take(Batch)
            .ToListAsync(cancellationToken);
        var changed = 0;
        foreach (var version in pending)
        {
            if (version.IsOverdue(clock.GetUtcNow()))
            {
                version.Fail("The app's pipeline kept no preview for this version.");
                changed++;
                continue;
            }

            var slug = await db.Projects
                .Where(project => project.Id == version.ProjectId)
                .Select(project => project.Slug)
                .SingleAsync(cancellationToken);
            await using var download = await pipelines.DownloadArtifactAsync(slug, version.Commit, Artifact, cancellationToken);
            if (download is null)
            {
                continue;
            }

            await SaveAsync(version, download, cancellationToken);
            changed++;
        }

        await db.SaveChangesAsync(cancellationToken);
        foreach (var project in pending.Select(version => version.ProjectId).Distinct())
        {
            await PruneAsync(project, cancellationToken);
        }

        return changed;
    }

    private async Task SaveAsync(PreviewVersion version, Stream download, CancellationToken cancellationToken)
    {
        using var buffer = new MemoryStream();
        await CopyAtMostAsync(download, buffer, MaxArtifactBytes, cancellationToken);
        if (buffer.Length > MaxArtifactBytes)
        {
            version.Fail("The app's preview is too large to keep.");
            return;
        }

        buffer.Position = 0;
        await using var zip = new ZipArchive(buffer, ZipArchiveMode.Read);
        var saved = new Dictionary<string, string>(StringComparer.Ordinal);
        foreach (var entry in zip.Entries)
        {
            // The artifact's own folder, then the file: "preview/screens.js". Nothing deeper, nothing else.
            var parts = entry.FullName.Split('/');
            if (parts is not [Artifact, var name] || !Limits.TryGetValue(name, out var limit) || entry.Length > limit)
            {
                continue;
            }

            await using var content = await entry.OpenAsync(cancellationToken);
            await store.SaveAsync(version.ProjectId, version.Commit, name, content, cancellationToken);
            saved[name] = $"{version.ProjectId:N}/{version.Commit}/{name}";
        }

        if (!saved.TryGetValue("screens.js", out var screens))
        {
            version.Fail("The app's pipeline published a preview without its screens.");
            return;
        }

        version.Saved(screens, saved.GetValueOrDefault("picture.png"), saved.GetValueOrDefault("server.zip"));
    }

    private async Task PruneAsync(Guid projectId, CancellationToken cancellationToken)
    {
        var old = await db.PreviewVersions
            .Where(version => version.ProjectId == projectId
                && version.Kind == PreviewVersionKind.Merged
                && version.State != PreviewVersionState.Pending)
            .OrderByDescending(version => version.CreatedAt)
            .Skip(PreviewVersion.KeptMerged)
            .ToListAsync(cancellationToken);
        foreach (var version in old)
        {
            await store.DeleteAsync(version.ProjectId, version.Commit, cancellationToken);
        }

        db.PreviewVersions.RemoveRange(old);
        await db.SaveChangesAsync(cancellationToken);
    }

    private static async Task CopyAtMostAsync(Stream from, Stream to, long limit, CancellationToken cancellationToken)
    {
        var chunk = new byte[81_920];
        int read;
        while ((read = await from.ReadAsync(chunk, cancellationToken)) > 0)
        {
            await to.WriteAsync(chunk.AsMemory(0, read), cancellationToken);
            if (to.Length > limit)
            {
                return;
            }
        }
    }
}
