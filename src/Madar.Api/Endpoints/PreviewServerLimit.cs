using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Identity.Web;

namespace Madar.Api.Endpoints;

/// <summary>Starting a preview's whole app: one call per person and project every 5 seconds (contracts/preview-api.md).</summary>
internal static class PreviewServerLimit
{
    public const string Policy = "preview-server";

    public static void Add(RateLimiterOptions options) => options.AddPolicy(Policy, context =>
        RateLimitPartition.GetFixedWindowLimiter(
            $"{context.User.GetObjectId()}:{context.Request.RouteValues["id"]}",
            _ => new FixedWindowRateLimiterOptions { PermitLimit = 1, Window = TimeSpan.FromSeconds(5) }));
}
