namespace Madar.Application.DevOps;

public sealed record SourceFile(string Path, string Content);

/// <summary>A change to one file. Null content deletes it.</summary>
public sealed record FileChange(string Path, string? Content);

public sealed record Commit(string Id, string Message, string Author, DateTimeOffset At, string? Url);

public enum WorkItemState
{
    New,
    Active,
    Done,
}

public sealed record WorkItem(int Id, string Title, string Description, WorkItemState State, string? Url);

public enum PullRequestState
{
    Open,
    Merged,
    Abandoned,
}

/// <param name="Problems">Why its latest checks failed. Empty while they run or when they passed.</param>
/// <param name="Head">The last commit of its branch, when known.</param>
/// <param name="Merged">The commit it made on main, once merged and when known.</param>
public sealed record PullRequest(
    int Id,
    string Title,
    PullRequestState State,
    string? Url,
    IReadOnlyList<string> Problems,
    string? Head = null,
    string? Merged = null);

public sealed record PipelineRun(string Name, string Version, string Status, DateTimeOffset StartedAt, string? Url);

public sealed record LiveVersion(string Version, string Status, string? Url);

public sealed record Connection(string Name, bool IsLocal, string? Url);

/// <summary>Where projects live. Azure DevOps, or folders on this machine during development.</summary>
public interface IConnections
{
    Task<Connection> GetAsync(CancellationToken cancellationToken);
}

public interface IRepositories
{
    Task<bool> ExistsAsync(string slug, CancellationToken cancellationToken);

    Task CreateAsync(string slug, IReadOnlyList<SourceFile> files, CancellationToken cancellationToken);

    Task<IReadOnlyList<string>> ListPathsAsync(string slug, CancellationToken cancellationToken);

    Task<string?> ReadAsync(string slug, string path, CancellationToken cancellationToken);

    /// <summary>The text files under a folder, with their content.</summary>
    Task<IReadOnlyList<SourceFile>> ReadFolderAsync(string slug, string folder, CancellationToken cancellationToken);

    /// <summary>The text files under a folder as they are at a commit (a full, verified commit id).</summary>
    Task<IReadOnlyList<SourceFile>> ReadFolderAtAsync(
        string slug,
        string folder,
        string commit,
        CancellationToken cancellationToken);

    Task<IReadOnlyList<Commit>> ListCommitsAsync(string slug, CancellationToken cancellationToken);

    /// <summary>Commits the changes to a branch and opens a pull request that closes the work item.</summary>
    Task<PullRequest> OpenPullRequestAsync(
        string slug,
        string branch,
        string title,
        int workItemId,
        IReadOnlyList<FileChange> changes,
        CancellationToken cancellationToken);

    /// <summary>Adds a commit to the branch of an open pull request, and returns it when known.</summary>
    Task<string?> UpdatePullRequestAsync(
        string slug,
        string branch,
        string message,
        IReadOnlyList<FileChange> changes,
        CancellationToken cancellationToken);

    Task<PullRequest> GetPullRequestAsync(string slug, int id, CancellationToken cancellationToken);
}

public interface IBoards
{
    Task<WorkItem> CreateAsync(string slug, string title, string description, CancellationToken cancellationToken);

    Task<IReadOnlyList<WorkItem>> ListAsync(string slug, CancellationToken cancellationToken);

    Task SetStateAsync(string slug, int id, WorkItemState state, CancellationToken cancellationToken);
}

public interface IPipelines
{
    Task<IReadOnlyList<PipelineRun>> ListRunsAsync(string slug, CancellationToken cancellationToken);

    /// <summary>What test runs, as far as its last deployment tells. Null when nothing was deployed.</summary>
    Task<LiveVersion?> GetLiveAsync(string slug, CancellationToken cancellationToken);

    /// <summary>Asks the GitOps repository to run a version. Returns the pull request, or null when nothing can deploy.</summary>
    Task<PullRequest?> DeployAsync(string slug, string version, CancellationToken cancellationToken);

    /// <summary>A zip of an artifact published by the successful run of the app's pipeline on main for a commit,
    /// or null while there is none (still running, failed, or no pipelines here).</summary>
    Task<Stream?> DownloadArtifactAsync(string slug, string commit, string artifact, CancellationToken cancellationToken);
}

/// <summary>The platform repository, which gives each project its identity, database schema and sign-in.</summary>
public interface IPlatformProjects
{
    Task RegisterAsync(string slug, CancellationToken cancellationToken);
}

/// <summary>A failure the user can act on, with a message safe to show.</summary>
public sealed class DevOpsException(string message, Exception? inner = null) : Exception(message, inner);
