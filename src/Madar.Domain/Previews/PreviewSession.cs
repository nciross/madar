using Madar.Domain.Building;

namespace Madar.Domain.Previews;

public enum PreviewSessionState
{
    Starting,
    Ready,

    /// <summary>Every sandbox of the pool is in use: the project waits for one.</summary>
    Waiting,
    Failed,

    /// <summary>Not used for <see cref="PreviewSession.IdleLimit"/>: the sandbox was given back to the pool.</summary>
    Released,
}

/// <summary>
/// What Madar knows of the sandbox where a project's whole app runs for its preview. One per project; the
/// sandbox itself lives in the session pool and is the source of truth for whether it still runs.
/// </summary>
public sealed class PreviewSession
{
    public const int MaxErrorLength = 500;
    public static readonly TimeSpan IdleLimit = TimeSpan.FromMinutes(15);

    /// <summary>The preview host notes each use at most this often, so a busy preview doesn't write on every request.</summary>
    public static readonly TimeSpan UseInterval = TimeSpan.FromMinutes(1);

    private PreviewSession(Guid projectId, string commit)
    {
        ProjectId = projectId;
        Commit = commit;
    }

    public Guid ProjectId { get; }

    /// <summary>The commit whose server package runs, or is starting, in the sandbox.</summary>
    public string Commit { get; private set; }

    public PreviewSessionState State { get; private set; } = PreviewSessionState.Starting;

    public DateTimeOffset StartedAt { get; private set; }

    public DateTimeOffset LastUsedAt { get; private set; }

    public string? Error { get; private set; }

    public static PreviewSession Start(Guid projectId, string commit, DateTimeOffset now) =>
        new(projectId, CheckCommit(commit)) { StartedAt = now, LastUsedAt = now };

    /// <summary>Starts again, with the same or a newer commit, after a release, a failure or a new version.</summary>
    public void Restart(string commit, DateTimeOffset now)
    {
        Commit = CheckCommit(commit);
        State = PreviewSessionState.Starting;
        StartedAt = now;
        LastUsedAt = now;
        Error = null;
    }

    public void Ready()
    {
        State = PreviewSessionState.Ready;
        Error = null;
    }

    public void Wait()
    {
        State = PreviewSessionState.Waiting;
        Error = null;
    }

    public void Fail(string error)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(error);
        State = PreviewSessionState.Failed;
        Error = error.Length > MaxErrorLength ? error[..MaxErrorLength] : error;
    }

    public void Release() => State = PreviewSessionState.Released;

    /// <summary>Notes a use of the preview; true when the change must be saved (at most once a <see cref="UseInterval"/>).</summary>
    public bool Used(DateTimeOffset now)
    {
        if (now - LastUsedAt < UseInterval)
        {
            return false;
        }

        LastUsedAt = now;
        return true;
    }

    public bool IsIdle(DateTimeOffset now) => State != PreviewSessionState.Released && now - LastUsedAt >= IdleLimit;

    private static string CheckCommit(string commit) =>
        BuildRun.IsCommit(commit)
            ? commit
            : throw new ArgumentException("A commit is 40 lowercase hexadecimal characters.", nameof(commit));
}
