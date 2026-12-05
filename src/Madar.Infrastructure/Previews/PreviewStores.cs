using Azure;
using Azure.Core;
using Azure.Storage.Blobs;
using Madar.Application.Previews;
using Madar.Domain.Building;

namespace Madar.Infrastructure.Previews;

/// <summary>Where a saved preview's files go: one folder per project and commit, three known names.</summary>
internal static class PreviewFiles
{
    public const string Screens = "screens.js";
    public const string Picture = "picture.png";
    public const string Server = "server.zip";

    private static readonly string[] Names = [Screens, Picture, Server];

    public static string Folder(Guid projectId, string commit) =>
        BuildRun.IsCommit(commit)
            ? $"{projectId:N}/{commit}/"
            : throw new ArgumentException("A commit is 40 lowercase hexadecimal characters.", nameof(commit));

    public static string Path(Guid projectId, string commit, string name) =>
        Names.Contains(name, StringComparer.Ordinal)
            ? Folder(projectId, commit) + name
            : throw new ArgumentException($"A saved preview holds only {string.Join(", ", Names)}.", nameof(name));
}

/// <summary>Saved previews in a private Blob Storage container, reached with Madar's managed identity: no key.</summary>
public sealed class BlobPreviewStore(Uri container, TokenCredential credential) : IPreviewStore
{
    private readonly BlobContainerClient _container = new(container, credential);

    public bool IsAvailable => true;

    public async Task SaveAsync(Guid projectId, string commit, string name, Stream content, CancellationToken cancellationToken) =>
        await _container.GetBlobClient(PreviewFiles.Path(projectId, commit, name))
            .UploadAsync(content, overwrite: true, cancellationToken);

    public async Task<Stream?> OpenAsync(Guid projectId, string commit, string name, CancellationToken cancellationToken)
    {
        try
        {
            return await _container.GetBlobClient(PreviewFiles.Path(projectId, commit, name))
                .OpenReadAsync(cancellationToken: cancellationToken);
        }
        catch (RequestFailedException exception) when (exception.Status == 404)
        {
            return null;
        }
    }

    public async Task DeleteAsync(Guid projectId, string commit, CancellationToken cancellationToken)
    {
        await foreach (var blob in _container.GetBlobsAsync(
            Azure.Storage.Blobs.Models.BlobTraits.None,
            Azure.Storage.Blobs.Models.BlobStates.None,
            PreviewFiles.Folder(projectId, commit),
            cancellationToken))
        {
            await _container.DeleteBlobIfExistsAsync(blob.Name, cancellationToken: cancellationToken);
        }
    }
}

/// <summary>Saved previews in a folder on this machine. Development only, like Local DevOps.</summary>
public sealed class LocalPreviewStore(string root) : IPreviewStore
{
    public bool IsAvailable => true;

    public async Task SaveAsync(Guid projectId, string commit, string name, Stream content, CancellationToken cancellationToken)
    {
        var path = Full(PreviewFiles.Path(projectId, commit, name));
        Directory.CreateDirectory(System.IO.Path.GetDirectoryName(path)!);
        await using var file = File.Create(path);
        await content.CopyToAsync(file, cancellationToken);
    }

    public Task<Stream?> OpenAsync(Guid projectId, string commit, string name, CancellationToken cancellationToken)
    {
        var path = Full(PreviewFiles.Path(projectId, commit, name));
        return Task.FromResult<Stream?>(File.Exists(path) ? File.OpenRead(path) : null);
    }

    public Task DeleteAsync(Guid projectId, string commit, CancellationToken cancellationToken)
    {
        var folder = Full(PreviewFiles.Folder(projectId, commit));
        if (Directory.Exists(folder))
        {
            Directory.Delete(folder, recursive: true);
        }

        return Task.CompletedTask;
    }

    private string Full(string relative) => System.IO.Path.Combine(root, relative);
}
