namespace Madar.Api.Security;

internal static class SecurityHeaders
{
    // The preview runs generated code: no same-origin, no network, no navigation, only inside Madar.
    // Used only while no preview host is configured; with one, the preview host serves the frame instead.
    private const string PreviewPolicy =
        "sandbox allow-scripts allow-forms; default-src 'none'; script-src 'self' 'unsafe-inline'; " +
        "style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; " +
        "frame-ancestors 'self'; base-uri 'none'; form-action 'none'";

    /// <summary>The preview host's origin from Preview:HostOrigin, or null when the preview runs on Madar's own origin.</summary>
    public static string? PreviewHostOrigin(IConfiguration configuration) =>
        configuration["Preview:HostOrigin"] is { Length: > 0 } origin
            && Uri.TryCreate(origin, UriKind.Absolute, out var parsed)
            && (parsed.Scheme == Uri.UriSchemeHttps || (parsed.Scheme == Uri.UriSchemeHttp && parsed.IsLoopback))
            && parsed.AbsolutePath == "/"
                ? parsed.GetLeftPart(UriPartial.Authority)
                : null;

    // WebAssembly compiles the preview; it cannot evaluate JavaScript text. Frames: sign-in, and the
    // preview, which comes from its own host when there is one. Images may also be blob: addresses,
    // which only ever hold the app pictures Madar's own page fetched with the person's sign-in.
    private static string Policy(string? previewHost) =>
        "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; img-src 'self' blob:; " +
        "connect-src 'self' https://login.microsoftonline.com; " +
        $"frame-src {previewHost ?? "'self'"} https://login.microsoftonline.com; " +
        "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'";

    public static void UseSecurityHeaders(this WebApplication app)
    {
        var previewHost = PreviewHostOrigin(app.Configuration);
        var policy = Policy(previewHost);
        app.Use((context, next) =>
        {
            var onPreviewPath = context.Request.Path.StartsWithSegments("/preview", StringComparison.OrdinalIgnoreCase);
            // With a preview host, Madar's origin never serves the frame that runs generated code.
            if (onPreviewPath && previewHost is not null)
            {
                context.Response.StatusCode = StatusCodes.Status404NotFound;
                return Task.CompletedTask;
            }

            var headers = context.Response.Headers;
            headers.ContentSecurityPolicy = onPreviewPath ? PreviewPolicy : policy;
            headers.XContentTypeOptions = "nosniff";
            headers["Referrer-Policy"] = "no-referrer";
            headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()";
            return next(context);
        });
    }
}
