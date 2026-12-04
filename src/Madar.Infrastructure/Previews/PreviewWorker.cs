using Madar.Application.Previews;
using Mediator;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace Madar.Infrastructure.Previews;

/// <summary>Every hour, removes the preview tickets that have expired.</summary>
public sealed partial class PreviewWorker(IServiceScopeFactory scopes, ILogger<PreviewWorker> logger) : BackgroundService
{
    private static readonly TimeSpan Every = TimeSpan.FromHours(1);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(Every);
        try
        {
            while (await timer.WaitForNextTickAsync(stoppingToken))
            {
                try
                {
                    await using var scope = scopes.CreateAsyncScope();
                    await scope.ServiceProvider.GetRequiredService<ISender>()
                        .Send(new RemoveExpiredTicketsCommand(), stoppingToken);
                }
                catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
                {
                    return;
                }
#pragma warning disable CA1031 // A database that is briefly away must not stop the clean-up for good.
                catch (Exception exception)
#pragma warning restore CA1031
                {
                    LogFailure(logger, exception);
                }
            }
        }
        catch (OperationCanceledException)
        {
            // Stopping.
        }
    }

    [LoggerMessage(LogLevel.Error, "Removing expired preview tickets failed.")]
    private static partial void LogFailure(ILogger logger, Exception exception);
}
