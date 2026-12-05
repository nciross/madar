using System.Collections.Concurrent;
using System.Security.Cryptography;
using System.Text;
using Madar.Application;
using Madar.Application.Previews;
using Madar.Infrastructure;
using Mediator;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace Madar.Api.PreviewHost;

/// <summary>
/// The preview's own web address: the same image as Madar, started with "preview-host". It serves the
/// preview frame under /p/{ticket}/ to whoever holds a valid ticket, and nothing else: no sign-in, no
/// Madar API, no Madar page. Generated code therefore never runs on Madar's origin, and Madar's sign-in,
/// kept in that origin's storage, is out of its reach.
/// </summary>
internal static class PreviewHostApp
{
    /// <summary>The frame runs generated code: no same-origin, no navigation, framed only by Madar. Its only network
    /// is its own preview host, which relays to the project's sandbox (the owner's exception, specs/005-live-preview FR-013).</summary>
    internal static string Policy(string madarOrigin) =>
        "sandbox allow-scripts allow-forms; default-src 'none'; script-src 'self' 'unsafe-inline'; " +
        "style-src 'unsafe-inline'; img-src 'self' data:; font-src data:; connect-src 'self'; " +
        $"frame-ancestors {madarOrigin}; base-uri 'none'; form-action 'none'";

    private static readonly TimeSpan Remembered = TimeSpan.FromSeconds(60);
    private static readonly string[] Files = ["index.html", "frame.js"];

    public static bool IsRequested(string[] args, IConfiguration configuration) =>
        args is ["preview-host"] || configuration["Mode"] == "preview-host";

    public static void Configure(WebApplicationBuilder builder)
    {
        // Only the ticket check is used here; the builder's handlers and their services are not registered.
        builder.Host.UseDefaultServiceProvider(options =>
        {
            options.ValidateOnBuild = false;
            options.ValidateScopes = true;
        });
        builder.Services.AddApplication();
        builder.Services.AddInfrastructure(builder.Configuration, allowDatabasePassword: builder.Environment.IsDevelopment());
        builder.Services.TryAddSingleton(TimeProvider.System);
        builder.Services.AddSingleton<TicketCache>();
        builder.Services.AddSingleton<Relay.UseNotes>();
        builder.Services.AddPreviewSessions(builder.Configuration, builder.Environment.IsDevelopment());
        builder.Services.AddHealthChecks();
    }

    public static void Map(WebApplication app)
    {
        var madarOrigin = app.Configuration["PreviewHost:MadarOrigin"] is { Length: > 0 } origin
            && Uri.TryCreate(origin, UriKind.Absolute, out var parsed)
            && parsed.AbsolutePath == "/"
                ? parsed.GetLeftPart(UriPartial.Authority)
                : throw new InvalidOperationException("PreviewHost:MadarOrigin must be Madar's origin, such as https://madar.example.com.");
        var folder = app.Configuration["PreviewHost:Files"] is { Length: > 0 } configured
            ? configured
            : Path.Combine(app.Environment.ContentRootPath, "wwwroot", "preview");
        var policy = Policy(madarOrigin);

        app.Use((context, next) =>
        {
            var headers = context.Response.Headers;
            headers.ContentSecurityPolicy = policy;
            headers.XContentTypeOptions = "nosniff";
            // The ticket is in the address: it must never travel to another site as a referrer.
            headers["Referrer-Policy"] = "no-referrer";
            headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()";
            headers.CacheControl = "no-store";
            return next(context);
        });

        app.MapHealthChecks("/alive");
        app.MapGet("/p/{ticket}/{file?}", async (
            string ticket,
            string? file,
            TicketCache tickets,
            ISender sender,
            CancellationToken cancellationToken) =>
        {
            var name = file ?? "index.html";
            if (!Files.Contains(name, StringComparer.Ordinal)
                || await tickets.ProjectOfAsync(ticket, sender, cancellationToken) is null)
            {
                return Results.NotFound();
            }

            var path = Path.Combine(folder, name);
            return File.Exists(path)
                ? Results.File(path, name.EndsWith(".js", StringComparison.Ordinal) ? "text/javascript" : "text/html")
                : Results.NotFound();
        });
        Relay.Map(app);
        app.MapFallback(() => Results.NotFound());
    }

    /// <summary>Remembers a ticket's answer for a minute, so a page and its script cost one database read.</summary>
    internal sealed class TicketCache(TimeProvider clock)
    {
        private readonly ConcurrentDictionary<string, (Guid? Project, DateTimeOffset Until)> _answers = new();

        public async Task<Guid?> ProjectOfAsync(string secret, ISender sender, CancellationToken cancellationToken)
        {
            var key = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(secret)));
            var now = clock.GetUtcNow();
            if (_answers.TryGetValue(key, out var known) && known.Until > now)
            {
                return known.Project;
            }

            var project = await sender.Send(new CheckPreviewTicketQuery(secret), cancellationToken);
            if (_answers.Count > 10_000)
            {
                _answers.Clear();
            }

            _answers[key] = (project, now + Remembered);
            return project;
        }
    }
}
