using System.Diagnostics;
using System.Globalization;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Azure.Core;
using Madar.Application.Previews;

namespace Madar.Infrastructure.Previews;

/// <summary>The session runner's routes (madar-template runner/): PUT /package, GET /health, ANY /app/*.</summary>
internal static class Runner
{
    public const string Health = "/health";
    public const string Package = "/package";
    public const string App = "/app";

    private sealed record HealthBody(string State, string? Error);

    public static async Task<PreviewServer> ReadHealthAsync(HttpResponseMessage response, CancellationToken cancellationToken)
    {
        if (!response.IsSuccessStatusCode)
        {
            return Unreachable(response.StatusCode);
        }

        var health = await response.Content.ReadFromJsonAsync<HealthBody>(cancellationToken);
        return health?.State switch
        {
            "Ready" => new(PreviewServerState.Ready, null, null, null),
            "Starting" => new(PreviewServerState.Starting, null, null, null),
            "Failed" => new(PreviewServerState.Failed, null, null, health.Error ?? "The app stopped."),
            // A sandbox with no package: new, or given back to the pool and handed out again.
            _ => new(PreviewServerState.Released, null, null, null),
        };
    }

    public static async Task<PreviewServer> ReadStartAsync(HttpResponseMessage response, CancellationToken cancellationToken) =>
        response.StatusCode switch
        {
            HttpStatusCode.Accepted => new(PreviewServerState.Starting, null, null, null),
            HttpStatusCode.BadRequest => new(PreviewServerState.Failed, null, null, Short(await response.Content.ReadAsStringAsync(cancellationToken))),
            HttpStatusCode.RequestEntityTooLarge => new(PreviewServerState.Failed, null, null, "The app's server package is larger than 100 MB."),
            _ => Unreachable(response.StatusCode),
        };

    public static HttpContent PackageContent(Stream package)
    {
        var content = new StreamContent(package);
        content.Headers.ContentType = new MediaTypeHeaderValue("application/zip");
        return content;
    }

    /// <summary>The pool answers 429 or 503 when every sandbox is in use (to confirm against the pool, research.md R3).</summary>
    private static PreviewServer Unreachable(HttpStatusCode status) =>
        status is HttpStatusCode.TooManyRequests or HttpStatusCode.ServiceUnavailable
            ? new(PreviewServerState.Waiting, null, null, null)
            : new(PreviewServerState.Failed, null, null, $"The preview sandbox could not be reached ({(int)status}).");

    private static string Short(string text) =>
        string.IsNullOrWhiteSpace(text) ? "The app's server package was refused." : text.Length <= 500 ? text : text[..500];
}

/// <summary>
/// The session pool in Azure Container Apps: Madar's managed identity calls the pool's management endpoint, which
/// hands each project its own Hyper-V-isolated sandbox (the session identifier is the project id).
/// </summary>
public sealed class AzureSessions(HttpClient http, Uri endpoint, TokenCredential credential) : IPreviewSessions
{
    private static readonly TokenRequestContext Scope = new(["https://dynamicsessions.io/.default"]);

    public bool IsAvailable => true;

    public async Task<PreviewServer> GetAsync(Guid projectId, CancellationToken cancellationToken)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, Address(projectId, Runner.Health));
        using var response = await SendToPoolAsync(request, cancellationToken);
        return await Runner.ReadHealthAsync(response, cancellationToken);
    }

    public async Task<PreviewServer> StartAsync(Guid projectId, string commit, Stream package, CancellationToken cancellationToken)
    {
        using var request = new HttpRequestMessage(HttpMethod.Put, Address(projectId, Runner.Package))
        {
            Content = Runner.PackageContent(package),
        };
        using var response = await SendToPoolAsync(request, cancellationToken);
        return await Runner.ReadStartAsync(response, cancellationToken);
    }

    public Task<HttpResponseMessage> SendAsync(Guid projectId, HttpRequestMessage request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        request.RequestUri = Address(projectId, Runner.App + request.RequestUri!.OriginalString);
        return SendToPoolAsync(request, cancellationToken);
    }

    /// <summary>The pool gives a sandbox back after its cooldown; nothing to do.</summary>
    public Task ReleaseAsync(Guid projectId, CancellationToken cancellationToken) => Task.CompletedTask;

    internal Uri Address(Guid projectId, string pathAndQuery)
    {
        var query = pathAndQuery.IndexOf('?', StringComparison.Ordinal);
        var path = query < 0 ? pathAndQuery : pathAndQuery[..query];
        var identifier = "identifier=" + projectId.ToString("N", CultureInfo.InvariantCulture);
        return new UriBuilder(endpoint)
        {
            Path = endpoint.AbsolutePath.TrimEnd('/') + path,
            Query = query < 0 ? identifier : identifier + "&" + pathAndQuery[(query + 1)..],
        }.Uri;
    }

    private async Task<HttpResponseMessage> SendToPoolAsync(HttpRequestMessage request, CancellationToken cancellationToken)
    {
        var token = await credential.GetTokenAsync(Scope, cancellationToken);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token.Token);
        return await http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, cancellationToken);
    }
}

/// <summary>
/// Development only: the runner image in the local container runtime, one container per project, published on the
/// loopback. A container is weaker isolation than the pool's sandboxes; it exists to work on the preview locally.
/// </summary>
public sealed class LocalSessions(HttpClient http, string engine, string image, int maxSessions) : IPreviewSessions
{
    private const string Label = "madar.preview=1";
    private static readonly TimeSpan RunnerStart = TimeSpan.FromSeconds(30);

    public bool IsAvailable => true;

    public async Task<PreviewServer> GetAsync(Guid projectId, CancellationToken cancellationToken)
    {
        if (await RunnerAsync(projectId, cancellationToken) is not { } runner)
        {
            return new(PreviewServerState.Released, null, null, null);
        }

        using var response = await http.GetAsync(new Uri(runner, Runner.Health), cancellationToken);
        return await Runner.ReadHealthAsync(response, cancellationToken);
    }

    public async Task<PreviewServer> StartAsync(Guid projectId, string commit, Stream package, CancellationToken cancellationToken)
    {
        var runner = await RunnerAsync(projectId, cancellationToken);
        if (runner is null)
        {
            var running = await ContainerAsync(["ps", "--quiet", "--filter", "label=" + Label], cancellationToken);
            if (running.Split('\n', StringSplitOptions.RemoveEmptyEntries).Length >= maxSessions)
            {
                return new(PreviewServerState.Waiting, null, null, null);
            }

            await ContainerAsync(
                ["run", "--detach", "--rm", "--name", Name(projectId), "--label", Label,
                    "--publish", "127.0.0.1::8080", image],
                cancellationToken);
            runner = await WaitForRunnerAsync(projectId, cancellationToken);
        }

        using var response = await http.PutAsync(new Uri(runner, Runner.Package), Runner.PackageContent(package), cancellationToken);
        return await Runner.ReadStartAsync(response, cancellationToken);
    }

    public async Task<HttpResponseMessage> SendAsync(Guid projectId, HttpRequestMessage request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        if (await RunnerAsync(projectId, cancellationToken) is not { } runner)
        {
            return new HttpResponseMessage(HttpStatusCode.ServiceUnavailable);
        }

        request.RequestUri = new Uri(runner, Runner.App + request.RequestUri!.OriginalString);
        return await http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, cancellationToken);
    }

    public async Task ReleaseAsync(Guid projectId, CancellationToken cancellationToken)
    {
        if (await RunnerAsync(projectId, cancellationToken) is not null)
        {
            await ContainerAsync(["rm", "--force", Name(projectId)], cancellationToken);
        }
    }

    private static string Name(Guid projectId) => "madar-preview-" + projectId.ToString("N", CultureInfo.InvariantCulture);

    /// <summary>The runner's address on the loopback, or null when the project has no container.</summary>
    private async Task<Uri?> RunnerAsync(Guid projectId, CancellationToken cancellationToken)
    {
        try
        {
            var port = (await ContainerAsync(["port", Name(projectId), "8080/tcp"], cancellationToken)).Split('\n')[0].Trim();
            var colon = port.LastIndexOf(':');
            return colon > 0 && int.TryParse(port[(colon + 1)..], CultureInfo.InvariantCulture, out var number)
                ? new Uri($"http://127.0.0.1:{number.ToString(CultureInfo.InvariantCulture)}")
                : null;
        }
        catch (InvalidOperationException)
        {
            return null;
        }
    }

    private async Task<Uri> WaitForRunnerAsync(Guid projectId, CancellationToken cancellationToken)
    {
        var deadline = DateTimeOffset.UtcNow + RunnerStart;
        while (DateTimeOffset.UtcNow < deadline)
        {
            if (await RunnerAsync(projectId, cancellationToken) is { } runner)
            {
                try
                {
                    using var health = await http.GetAsync(new Uri(runner, Runner.Health), cancellationToken);
                    if (health.IsSuccessStatusCode)
                    {
                        return runner;
                    }
                }
                catch (HttpRequestException)
                {
                    // Not listening yet.
                }
            }

            await Task.Delay(500, cancellationToken);
        }

        throw new InvalidOperationException("The local preview runner did not start within 30 seconds.");
    }

    private async Task<string> ContainerAsync(string[] arguments, CancellationToken cancellationToken)
    {
        var start = new ProcessStartInfo(engine) { RedirectStandardOutput = true, RedirectStandardError = true };
        foreach (var argument in arguments)
        {
            start.ArgumentList.Add(argument);
        }

        using var process = Process.Start(start) ?? throw new InvalidOperationException($"{engine} could not start.");
        var output = process.StandardOutput.ReadToEndAsync(cancellationToken);
        var error = process.StandardError.ReadToEndAsync(cancellationToken);
        await process.WaitForExitAsync(cancellationToken);
        return process.ExitCode == 0
            ? await output
            : throw new InvalidOperationException($"{engine} {arguments[0]} failed: {(await error).Trim()}");
    }
}
