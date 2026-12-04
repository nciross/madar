using Azure.Core;
using Azure.Identity;
using Madar.Application.Building;
using Madar.Application.DevOps;
using Madar.Application.Previews;
using Madar.Infrastructure.Building;
using Madar.Infrastructure.DevOps;
using Madar.Infrastructure.Previews;
using Madar.Infrastructure.Templates;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Madar.Infrastructure;

public static class BuildingServices
{
    private static readonly TimeSpan ModelTimeout = TimeSpan.FromMinutes(5);

    public static IServiceCollection AddBuilding(
        this IServiceCollection services,
        IConfiguration configuration,
        bool isDevelopment)
    {
        services.AddSingleton<TokenCredential>(_ => new DefaultAzureCredential());
        services.AddSingleton<ITemplates, TemplateGenerator>();
        services.AddSingleton(new DefaultModel(configuration["Platform:AiEndpoint"], configuration["Platform:AiDeployment"]));
        services.AddHttpClient<IChatModel, FoundryChatModel>(http => http.Timeout = ModelTimeout)
            .ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler { AllowAutoRedirect = false });
        services.AddHostedService<BuildWorker>();

        // Saved previews and the whole-app sandboxes come with their Azure resources; until then the
        // studio previews the screens only (specs/005-live-preview).
        services.AddSingleton<IPreviewStore, UnavailablePreviewStore>();
        services.AddSingleton<IPreviewSessions, UnavailablePreviewSessions>();
        services.AddHostedService<PreviewWorker>();

        if (configuration["DevOps:Mode"] == "Local")
        {
            if (!isDevelopment)
            {
                throw new InvalidOperationException("DevOps:Mode Local is for development only.");
            }

            var root = configuration["DevOps:LocalPath"] is { Length: > 0 } path
                ? path
                : Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "madar-dev");
            services.AddSingleton(provider => new LocalDevOps(root, provider.GetRequiredService<TimeProvider>()));
            services.AddSingleton<IConnections>(provider => provider.GetRequiredService<LocalDevOps>());
            services.AddSingleton<IRepositories>(provider => provider.GetRequiredService<LocalDevOps>());
            services.AddSingleton<IBoards>(provider => provider.GetRequiredService<LocalDevOps>());
            services.AddSingleton<IPipelines>(provider => provider.GetRequiredService<LocalDevOps>());
            services.AddSingleton<IPlatformProjects>(provider => provider.GetRequiredService<LocalDevOps>());
        }
        else
        {
            services.AddSingleton(new AzureDevOpsOptions(
                configuration["DevOps:Project"] ?? "Madar",
                configuration["DevOps:PlatformRepository"] ?? "madar-gitops",
                configuration["Platform:AppsDomain"],
                configuration["Platform:DevOpsOrganization"]));

            // Without this, the sign-in page of Azure DevOps would be followed and read as an answer.
            services.AddHttpClient<AzureDevOps>()
                .ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler { AllowAutoRedirect = false });
            services.AddTransient<IConnections>(provider => provider.GetRequiredService<AzureDevOps>());
            services.AddTransient<IRepositories>(provider => provider.GetRequiredService<AzureDevOps>());
            services.AddTransient<IBoards>(provider => provider.GetRequiredService<AzureDevOps>());
            services.AddTransient<IPipelines>(provider => provider.GetRequiredService<AzureDevOps>());
            services.AddTransient<IPlatformProjects>(provider => provider.GetRequiredService<AzureDevOps>());
        }

        return services;
    }
}
