namespace Madar.Api.Security;

internal static class SecurityHeaders
{
    // WebAssembly compiles the preview; it cannot evaluate JavaScript text.
    private const string ContentSecurityPolicy =
        "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; " +
        "connect-src 'self' https://login.microsoftonline.com; " +
        "frame-src 'self' https://login.microsoftonline.com; " +
        "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'";

    // The preview runs generated code: its own origin, no network, no navigation, only inside Madar.
    private const string PreviewPolicy =
        "sandbox allow-scripts allow-forms; default-src 'none'; script-src 'self' 'unsafe-inline'; " +
        "style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; " +
        "frame-ancestors 'self'; base-uri 'none'; form-action 'none'";

    public static void UseSecurityHeaders(this WebApplication app) =>
        app.Use((context, next) =>
        {
            var headers = context.Response.Headers;
            headers.ContentSecurityPolicy = context.Request.Path.StartsWithSegments("/preview", StringComparison.OrdinalIgnoreCase)
                ? PreviewPolicy
                : ContentSecurityPolicy;
            headers.XContentTypeOptions = "nosniff";
            headers["Referrer-Policy"] = "no-referrer";
            headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()";
            return next(context);
        });
}
