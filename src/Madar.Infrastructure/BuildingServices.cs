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
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace Madar.Infrastructure;

public static class BuildingServices
{
    private static readonly TimeSpan ModelTimeout = TimeSpan.FromMinutes(5);

    /// <summary>Long enough to send a 100 MB server package; the preview host's relay sets its own, shorter limit.</summary>
    private static readonly TimeSpan SessionTimeout = TimeSpan.FromMinutes(2);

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

        services.AddPreviewSessions(configuration, isDevelopment);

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

    private static void AddSessionClient(IServiceCollection services) =>
        services.AddHttpClient(nameof(IPreviewSessions), http => http.Timeout = SessionTimeout)
            .ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler { AllowAutoRedirect = false, UseCookies = false });

    private static HttpClient SessionClient(IServiceProvider provider) =>
        provider.GetRequiredService<IHttpClientFactory>().CreateClient(nameof(IPreviewSessions));

    /// <summary>Where projects' whole apps run for their preview. Also used alone by the preview host, which relays to them.</summary>
    public static IServiceCollection AddPreviewSessions(
        this IServiceCollection services,
        IConfiguration configuration,
        bool isDevelopment)
    {
        services.TryAddSingleton<TokenCredential>(_ => new DefaultAzureCredential());
        // The whole app in a sandbox (specs/005-live-preview, US3): the session pool with the managed identity when
        // Preview:SessionPoolUrl names its management endpoint; in development, the runner image in the local
        // container runtime when Preview:RunnerImage names it; otherwise none, and the preview shows the screens
        // with their temporary data.
        if (Uri.TryCreate(configuration["Preview:SessionPoolUrl"], UriKind.Absolute, out var pool)
            && pool.Scheme == Uri.UriSchemeHttps)
        {
            AddSessionClient(services);
            // Mirrors the pool in madar-gitops (5 ready, 30 at most); set both when the pool changes.
            services.TryAddSingleton(new PreviewPoolSize(
                configuration.GetValue("Preview:ReadySessions", 5), configuration.GetValue("Preview:MaxSessions", 30)));
            services.AddTransient<IPreviewSessions>(provider => new AzureSessions(
                SessionClient(provider), pool, provider.GetRequiredService<TokenCredential>()));
        }
        else if (isDevelopment && configuration["Preview:RunnerImage"] is { Length: > 0 } image)
        {
            var engine = configuration["Preview:ContainerEngine"] ?? "docker";
            var max = configuration.GetValue("Preview:MaxSessions", 3);
            AddSessionClient(services);
            services.TryAddSingleton(new PreviewPoolSize(0, max));
            services.AddTransient<IPreviewSessions>(provider => new LocalSessions(SessionClient(provider), engine, image, max));
        }
        else
        {
            services.AddSingleton<IPreviewSessions, UnavailablePreviewSessions>();
            services.TryAddSingleton(new PreviewPoolSize(0, 0));
        }

        return services;
    }
}
