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

        // Saved previews: Blob Storage with the managed identity when Preview:StorageUrl names a container,
        // a folder on this machine in development against Azure DevOps (local folders have no pipeline to
        // build them), otherwise none and the studio bundles the screens itself.
        if (Uri.TryCreate(configuration["Preview:StorageUrl"], UriKind.Absolute, out var storage)
            && storage.Scheme == Uri.UriSchemeHttps)
        {
            services.AddSingleton<IPreviewStore>(provider =>
                new BlobPreviewStore(storage, provider.GetRequiredService<TokenCredential>()));
        }
        else if (isDevelopment && configuration["DevOps:Mode"] != "Local")
        {
            services.AddSingleton<IPreviewStore>(new LocalPreviewStore(Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "madar-dev", "previews")));
        }
        else
        {
            services.AddSingleton<IPreviewStore, UnavailablePreviewStore>();
        }

        // The whole-app sandboxes come with their Azure resources (specs/005-live-preview, US3).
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
