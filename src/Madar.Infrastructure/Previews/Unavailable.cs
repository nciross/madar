using Madar.Application.Previews;

namespace Madar.Infrastructure.Previews;

/// <summary>Used until saved previews are configured: nothing is kept, and the studio bundles the screens itself.</summary>
internal sealed class UnavailablePreviewStore : IPreviewStore
{
    public bool IsAvailable => false;

    public Task SaveAsync(Guid projectId, string commit, string name, Stream content, CancellationToken cancellationToken) =>
        throw new InvalidOperationException("Saved previews are not configured.");

    public Task<Stream?> OpenAsync(Guid projectId, string commit, string name, CancellationToken cancellationToken) =>
        Task.FromResult<Stream?>(null);

    public Task DeleteAsync(Guid projectId, string commit, CancellationToken cancellationToken) => Task.CompletedTask;
}

/// <summary>Used until a sandbox pool is configured: the preview shows the screens with their temporary data.</summary>
internal sealed class UnavailablePreviewSessions : IPreviewSessions
{
    private static readonly PreviewServer Unavailable = new(PreviewServerState.Unavailable, null, null, null);

    public bool IsAvailable => false;

    public Task<PreviewServer> GetAsync(Guid projectId, CancellationToken cancellationToken) =>
        Task.FromResult(Unavailable);

    public Task<PreviewServer> StartAsync(
        Guid projectId,
        string commit,
        Stream package,
        CancellationToken cancellationToken) =>
        Task.FromResult(Unavailable);

    public Task<HttpResponseMessage> SendAsync(Guid projectId, HttpRequestMessage request, CancellationToken cancellationToken) =>
        Task.FromResult(new HttpResponseMessage(System.Net.HttpStatusCode.NotFound));

    public Task ReleaseAsync(Guid projectId, CancellationToken cancellationToken) => Task.CompletedTask;
}
