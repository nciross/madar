using Madar.Application.Building;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace Madar.Infrastructure.Building;

/// <summary>Carries out waiting runs, a few at a time.</summary>
public sealed partial class BuildWorker(IServiceScopeFactory scopes, ILogger<BuildWorker> logger) : BackgroundService
{
    private const int Parallel = 3;
    private static readonly TimeSpan Pause = TimeSpan.FromSeconds(1);

    protected override Task ExecuteAsync(CancellationToken stoppingToken) =>
        Task.WhenAll(Enumerable.Range(0, Parallel).Select(_ => WorkAsync(stoppingToken)));

    private async Task WorkAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            var worked = false;
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                var executor = scope.ServiceProvider.GetRequiredService<BuildExecutor>();
                if (await executor.TakeNextAsync(stoppingToken) is { } run)
                {
                    worked = true;
                    await executor.ExecuteAsync(run, stoppingToken);
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                return;
            }
#pragma warning disable CA1031 // One failed run, or a database that is briefly away, must not stop the worker.
            catch (Exception exception)
#pragma warning restore CA1031
            {
                LogFailure(logger, exception);
            }

            if (!worked)
            {
                try
                {
                    await Task.Delay(Pause, stoppingToken);
                }
                catch (OperationCanceledException)
                {
                    return;
                }
            }
        }
    }

    [LoggerMessage(LogLevel.Error, "The builder failed.")]
    private static partial void LogFailure(ILogger logger, Exception exception);
}
