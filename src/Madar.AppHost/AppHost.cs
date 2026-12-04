var builder = DistributedApplication.CreateBuilder(args);

// Local development only. Fixed addresses: the web app on 3000, the API on 5000, this dashboard on
// 8000 (Properties/launchSettings.json). Azure reads its settings from the container app and Key Vault.

// Sign-in. Not secrets, but they name the company's directory, so they stay out of this public
// repository: the dashboard asks for them once and keeps them in this AppHost's user secrets.
// Signing in also needs http://localhost:3000 among the registration's redirect addresses.
var tenantId = builder.AddParameter("azure-ad-tenant-id");
var clientId = builder.AddParameter("azure-ad-client-id");
var scope = builder.AddParameter("azure-ad-scope");

var database = builder.AddPostgres("postgres")
    .WithDataVolume()
    .AddDatabase("appdb");

var api = builder.AddDotnetProject("api", "../Madar.Api/Madar.Api.csproj")
    .WithEnvironment("ApplyMigrations", "true")
    .WithEnvironment("DevOps__Mode", "Local")
    .WithEnvironment("AzureAd__TenantId", tenantId)
    .WithEnvironment("AzureAd__ClientId", clientId)
    .WithEnvironment("AzureAd__Scope", scope)
    .WithReference(database)
    .WaitFor(database)
    .WithHttpHealthCheck("/health")
    .WithEndpoint("http", endpoint => endpoint.Port = 5000);

builder.AddViteApp("web", "../web")
    .WithBun()
    .WithEndpoint("http", endpoint => endpoint.Port = 3000)
    .WithReference(api)
    .WaitFor(api);

await builder.Build().RunAsync();
