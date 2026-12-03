using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using Azure.Core;
using Azure.Identity;
using Madar.Application.Building;
using Madar.Application.Common;
using Microsoft.EntityFrameworkCore;

namespace Madar.Infrastructure.Building;

/// <summary>The model the infrastructure created. An administrator can choose another.</summary>
public sealed record DefaultModel(string? Endpoint, string? Deployment);

/// <summary>A model deployed in Azure AI Foundry, called with the managed identity. There is no key.</summary>
public sealed class FoundryChatModel(
    HttpClient http,
    TokenCredential credential,
    IAppDbContext db,
    DefaultModel standard) : IChatModel
{
    private static readonly TokenRequestContext Scope = new(["https://cognitiveservices.azure.com/.default"]);

    public async Task<ModelReply> AskAsync(string instructions, string input, CancellationToken cancellationToken)
    {
        var chosen = await db.PlatformSettings
            .AsNoTracking()
            .OrderByDescending(settings => settings.ChangedAt)
            .Select(settings => new DefaultModel(settings.AiEndpoint, settings.AiDeployment))
            .FirstOrDefaultAsync(cancellationToken);
        var options = string.IsNullOrEmpty(chosen?.Endpoint) ? standard : chosen;
        if (string.IsNullOrEmpty(options.Endpoint) || string.IsNullOrEmpty(options.Deployment))
        {
            throw new ModelException("The AI service is not connected yet. An administrator connects it in the administration panel.");
        }

        try
        {
            var token = await credential.GetTokenAsync(Scope, cancellationToken);
            using var request = new HttpRequestMessage(
                HttpMethod.Post, $"{options.Endpoint.TrimEnd('/')}/openai/v1/chat/completions");
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token.Token);
            request.Content = JsonContent.Create(new
            {
                model = options.Deployment,
                response_format = new { type = "json_object" },
                messages = new[]
                {
                    new { role = "system", content = instructions },
                    new { role = "user", content = input },
                },
            });
            using var response = await http.SendAsync(request, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                throw new ModelException($"The AI service refused the request ({(int)response.StatusCode}).");
            }

            var body = (await response.Content.ReadFromJsonAsync<JsonNode>(cancellationToken))!;
            var choice = body["choices"]?[0];
            return choice?["message"]?["content"]?.GetValue<string>() is { Length: > 0 } text
                && choice["finish_reason"]?.GetValue<string>() != "length"
                ? new ModelReply(
                    text,
                    body["model"]?.GetValue<string>() ?? options.Deployment,
                    body["usage"]?["prompt_tokens"]?.GetValue<int>() ?? 0,
                    body["usage"]?["completion_tokens"]?.GetValue<int>() ?? 0)
                : throw new ModelException("The AI service did not finish its answer. Ask for something smaller.");
        }
        catch (HttpRequestException exception)
        {
            throw new ModelException("The AI service could not be reached.", exception);
        }
        catch (AuthenticationFailedException exception)
        {
            throw new ModelException("Madar does not have access to the AI service.", exception);
        }
        catch (TaskCanceledException exception) when (!cancellationToken.IsCancellationRequested)
        {
            throw new ModelException("The AI service took too long to answer.", exception);
        }
    }
}
