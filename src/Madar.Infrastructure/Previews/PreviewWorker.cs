using Madar.Application.Previews;
using Mediator;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace Madar.Infrastructure.Previews;

/// <summary>Saves versions waiting for their pipeline every 30 seconds, gives back idle sandboxes every minute, and
/// removes expired preview tickets every hour.</summary>
public sealed partial class PreviewWorker(IServiceScopeFactory scopes, ILogger<PreviewWorker> logger) : BackgroundService
{
    private static readonly TimeSpan Saving = TimeSpan.FromSeconds(30);
    private static readonly TimeSpan Releasing = TimeSpan.FromMinutes(1);
    private static readonly TimeSpan Cleaning = TimeSpan.FromHours(1);

    protected override Task ExecuteAsync(CancellationToken stoppingToken) =>
        Task.WhenAll(
            EveryAsync(Saving, new SavePendingPreviewsCommand(), stoppingToken),
            EveryAsync(Releasing, new ReleaseIdleSessionsCommand(), stoppingToken),
            EveryAsync(Cleaning, new RemoveExpiredTicketsCommand(), stoppingToken));

    private async Task EveryAsync(TimeSpan every, ICommand<int> command, CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(every);
        try
        {
            while (await timer.WaitForNextTickAsync(stoppingToken))
            {
                try
                {
                    await using var scope = scopes.CreateAsyncScope();
                    await scope.ServiceProvider.GetRequiredService<ISender>().Send(command, stoppingToken);
                }
                catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
                {
                    return;
                }
#pragma warning disable CA1031 // A database or Azure DevOps briefly away must not stop the work for good.
                catch (Exception exception)
#pragma warning restore CA1031
                {
                    LogFailure(logger, command.GetType().Name, exception);
                }
            }
        }
        catch (OperationCanceledException)
        {
            // Stopping.
        }
    }

    [LoggerMessage(LogLevel.Error, "The preview worker failed on {Work}.")]
    private static partial void LogFailure(ILogger logger, string work, Exception exception);
}
