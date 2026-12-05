using Madar.Domain.Building;

namespace Madar.Domain.Previews;

public enum PreviewVersionKind
{
    Merged,
    Task,
}

public enum PreviewVersionState
{
    Pending,
    Ready,
    Failed,
}

/// <summary>
/// A saved, ready-to-show version of a project: its screens bundle, the picture of its first screen and,
/// later, its server package, built by the app's pipeline for one commit and kept by Madar.
/// </summary>
public sealed class PreviewVersion
{
    public const int MaxErrorLength = 500;
    public const int MaxBlobLength = 300;
    public const int KeptMerged = 3;
    public static readonly TimeSpan PendingLimit = TimeSpan.FromMinutes(30);

    private PreviewVersion(Guid id, Guid projectId, string commit, PreviewVersionKind kind, DateTimeOffset createdAt)
    {
        Id = id;
        ProjectId = projectId;
        Commit = commit;
        Kind = kind;
        CreatedAt = createdAt;
    }

    public Guid Id { get; }

    public Guid ProjectId { get; }

    public string Commit { get; }

    public PreviewVersionKind Kind { get; }

    public PreviewVersionState State { get; private set; } = PreviewVersionState.Pending;

    public string? ScreensBlob { get; private set; }

    public string? PictureBlob { get; private set; }

    public string? ServerBlob { get; private set; }

    public string? Error { get; private set; }

    public DateTimeOffset CreatedAt { get; }

    public static PreviewVersion Create(Guid projectId, string commit, PreviewVersionKind kind, DateTimeOffset now)
    {
        if (!BuildRun.IsCommit(commit))
        {
            throw new ArgumentException("A commit is 40 lowercase hexadecimal characters.", nameof(commit));
        }

        return new PreviewVersion(Guid.CreateVersion7(now), projectId, commit, kind, now);
    }

    /// <summary>The pipeline's files are stored: the version can be shown. The picture and server package are optional.</summary>
    public void Saved(string screensBlob, string? pictureBlob, string? serverBlob)
    {
        if (State != PreviewVersionState.Pending)
        {
            throw new InvalidOperationException("Only a pending version can be saved.");
        }

        ScreensBlob = Blob(screensBlob) ?? throw new ArgumentException("The screens bundle is required.", nameof(screensBlob));
        PictureBlob = Blob(pictureBlob);
        ServerBlob = Blob(serverBlob);
        State = PreviewVersionState.Ready;
    }

    public void Fail(string error)
    {
        if (State != PreviewVersionState.Pending)
        {
            throw new InvalidOperationException("Only a pending version can fail.");
        }

        ArgumentException.ThrowIfNullOrWhiteSpace(error);
        Error = error.Length > MaxErrorLength ? error[..MaxErrorLength] : error;
        State = PreviewVersionState.Failed;
    }

    /// <summary>A version still pending after <see cref="PendingLimit"/> will not come: its pipeline failed or kept nothing.</summary>
    public bool IsOverdue(DateTimeOffset now) => State == PreviewVersionState.Pending && now - CreatedAt > PendingLimit;

    private static string? Blob(string? path) =>
        path is null ? null
        : path.Length is > 0 and <= MaxBlobLength && !path.Contains("..", StringComparison.Ordinal) ? path
        : throw new ArgumentException("A stored file's path is relative, without '..', and at most 300 characters.", nameof(path));
}
