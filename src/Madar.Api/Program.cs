using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Madar.Api.Endpoints;
using Madar.Api.PreviewHost;
using Madar.Api.Security;
using Madar.Application;
using Madar.Application.Common;
using Madar.Infrastructure;
using Madar.Infrastructure.Persistence;
using Madar.Infrastructure.Provisioning;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Identity.Web;

var builder = WebApplication.CreateBuilder(args);

if (args is ["provision-databases"])
{
    await DatabaseProvisioner.RunAsync(builder.Configuration, allowDatabasePassword: builder.Environment.IsDevelopment());
    return;
}

builder.AddKeyVaultSecrets();

// The preview's own web address runs the same image in a mode that serves only the preview frame.
if (PreviewHostApp.IsRequested(args, builder.Configuration))
{
    PreviewHostApp.Configure(builder);
    var previewHost = builder.Build();
    PreviewHostApp.Map(previewHost);
    await previewHost.RunAsync();
    return;
}

builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration, allowDatabasePassword: builder.Environment.IsDevelopment());
builder.Services.AddBuilding(builder.Configuration, builder.Environment.IsDevelopment());
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUser, HttpCurrentUser>();

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddMicrosoftIdentityWebApi(builder.Configuration.GetSection("AzureAd"));
builder.Services.AddAuthorizationBuilder()
    .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build())
    .AddPolicy(Policies.Admin, policy => policy.RequireAuthenticatedUser().RequireRole(Policies.AdminRole));

builder.Services.ConfigureHttpJsonOptions(options =>
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter(allowIntegerValues: false)));
builder.Services.Configure<RouteHandlerOptions>(options => options.ThrowOnBadRequest = false);
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<ValidationExceptionHandler>();
builder.Services.AddExceptionHandler<DevOpsExceptionHandler>();
builder.Services.AddHealthChecks().AddDbContextCheck<AppDbContext>();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.User.GetObjectId() ?? context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions { PermitLimit = 300, Window = TimeSpan.FromMinutes(1) }));
    PreviewServerLimit.Add(options);
});

var app = builder.Build();

app.UseExceptionHandler();
app.UseSecurityHeaders();
if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
    app.UseHttpsRedirection();
}

app.UseDefaultFiles();
app.UseStaticFiles();
app.UseAuthentication();
app.UseRateLimiter();
app.UseAuthorization();

app.MapHealthChecks("/health").AllowAnonymous();
app.MapHealthChecks("/alive", new() { Predicate = _ => false }).AllowAnonymous();
app.MapClientConfig();
app.MapFeatures();
app.MapFallbackToFile("index.html").AllowAnonymous();

// The deployment runs the same image with "migrate" before it starts the new version.
var migrateOnly = args is ["migrate"];
if (migrateOnly || (app.Environment.IsDevelopment() && app.Configuration.GetValue<bool>("ApplyMigrations")))
{
    await using var scope = app.Services.CreateAsyncScope();
    await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.MigrateAsync();
}

if (migrateOnly)
{
    return;
}

await app.RunAsync();

public partial class Program;
