namespace Madar.Application.Previews;

/// <summary>Where saved previews live: one folder per project and commit, holding the screens bundle, the
/// picture and the server package. Blob Storage in Azure, a folder on this machine during development.</summary>
public interface IPreviewStore
{
    bool IsAvailable { get; }

    Task SaveAsync(Guid projectId, string commit, string name, Stream content, CancellationToken cancellationToken);

    /// <summary>The saved file, or null when there is none.</summary>
    Task<Stream?> OpenAsync(Guid projectId, string commit, string name, CancellationToken cancellationToken);

    Task DeleteAsync(Guid projectId, string commit, CancellationToken cancellationToken);
}

public enum PreviewServerState
{
    /// <summary>No sandbox pool is configured: the preview shows the screens only.</summary>
    Unavailable,
    Starting,
    Ready,
    Waiting,
    Failed,
    Released,
}

/// <param name="Position">Place in the queue when every sandbox is in use.</param>
/// <param name="Error">Why it failed, in plain words.</param>
public sealed record PreviewServer(PreviewServerState State, string? Commit, int? Position, string? Error);

/// <summary>How many sandboxes the pool keeps ready and how many it runs at most, as configured for it.</summary>
public sealed record PreviewPoolSize(int Ready, int Max);

/// <summary>Where a project's whole app runs for its preview: a sandbox from the pool in Azure, the runner
/// image in the local container runtime during development.</summary>
public interface IPreviewSessions
{
    bool IsAvailable { get; }

    Task<PreviewServer> GetAsync(Guid projectId, CancellationToken cancellationToken);

    /// <summary>Starts the project's sandbox, or replaces what runs in it, with the server package of a commit.</summary>
    Task<PreviewServer> StartAsync(Guid projectId, string commit, Stream package, CancellationToken cancellationToken);

    /// <summary>Sends a request to the app running in the project's sandbox. The request's relative address is the
    /// app's own, such as <c>/api/notes?take=20</c>.</summary>
    Task<HttpResponseMessage> SendAsync(Guid projectId, HttpRequestMessage request, CancellationToken cancellationToken);

    /// <summary>Gives the project's sandbox back to the pool.</summary>
    Task ReleaseAsync(Guid projectId, CancellationToken cancellationToken);
}
