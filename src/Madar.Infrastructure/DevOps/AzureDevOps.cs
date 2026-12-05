using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using Azure.Core;
using Madar.Application.Common;
using Madar.Application.DevOps;
using Microsoft.EntityFrameworkCore;

namespace Madar.Infrastructure.DevOps;

/// <summary>Azure DevOps through its REST API, signed in as Madar's managed identity.</summary>
public sealed partial class AzureDevOps(
    HttpClient http,
    TokenCredential credential,
    IAppDbContext db,
    AzureDevOpsOptions options) : IConnections, IRepositories, IBoards, IPipelines, IPlatformProjects
{
    private const string Version = "api-version=7.1";
    private const string EmptyCommit = "0000000000000000000000000000000000000000";
    private const string RequireWorkItemPolicy = "40e92b44-2fe1-4dd6-b3d8-74a9c21d0c6e";
    private const string BuildPolicy = "0609b952-1397-4640-95ec-e00a01b2c241";
    private const string EnvironmentFile = "environments/test.bicepparam";
    private const int MaxItems = 200;
    private const int MaxProblems = 20;

    private static readonly JsonSerializerOptions Indented = new() { WriteIndented = true };

    private static readonly TokenRequestContext Scope = new(["499b84ac-1321-427f-aa17-267ca6975798/.default"]);

    private string? _root;

    public async Task<Connection> GetAsync(CancellationToken cancellationToken) =>
        new("Azure DevOps", IsLocal: false, await RootAsync(cancellationToken));

    public async Task<bool> ExistsAsync(string slug, CancellationToken cancellationToken)
    {
        using var response = await SendAsync(HttpMethod.Get, Repository(slug), null, cancellationToken);
        return response.StatusCode != HttpStatusCode.NotFound && await SucceededAsync(response, cancellationToken);
    }

    public async Task CreateAsync(string slug, IReadOnlyList<SourceFile> files, CancellationToken cancellationToken)
    {
        var repository = await CallAsync(
            HttpMethod.Post, $"git/repositories?{Version}", new { name = slug }, cancellationToken);
        var id = repository["id"]!.GetValue<string>();
        await CallAsync(HttpMethod.Post, $"git/repositories/{id}/pushes?{Version}", new
        {
            refUpdates = new[] { new { name = "refs/heads/main", oldObjectId = EmptyCommit } },
            commits = new[]
            {
                new
                {
                    comment = "Create the project from the Madar template",
                    changes = files.Select(file => Change("add", file.Path, file.Content)),
                },
            },
        }, cancellationToken);

        var yaml = files.Any(file => file.Path == "pipelines/ci.yml") ? "/pipelines/ci.yml" : "/pipelines/deploy.yml";
        var pipeline = await CallAsync(HttpMethod.Post, $"pipelines?{Version}", new
        {
            name = slug,
            configuration = new { type = "yaml", path = yaml, repository = new { id, type = "azureReposGit" } },
        }, cancellationToken);
        var scope = new[] { new { repositoryId = id, refName = "refs/heads/main", matchKind = "Exact" } };
        await AddPolicyAsync(RequireWorkItemPolicy, new { scope }, cancellationToken);
        await AddPolicyAsync(BuildPolicy, new
        {
            buildDefinitionId = pipeline["id"]!.GetValue<int>(),
            displayName = slug,
            queueOnSourceUpdateOnly = true,
            validDuration = 0,
            scope,
        }, cancellationToken);
    }

    public Task<IReadOnlyList<string>> ListPathsAsync(string slug, CancellationToken cancellationToken) =>
        ListPathsAsync(slug, "main", cancellationToken);

    private async Task<IReadOnlyList<string>> ListPathsAsync(
        string slug,
        string branch,
        CancellationToken cancellationToken)
    {
        var items = await CallAsync(
            HttpMethod.Get,
            $"{Items(slug)}?recursionLevel=Full&versionDescriptor.version={Uri.EscapeDataString(branch)}"
                + $"&versionDescriptor.versionType=branch&{Version}",
            null,
            cancellationToken);
        return [.. Values(items)
            .Where(item => item["gitObjectType"]?.GetValue<string>() == "blob")
            .Select(item => item["path"]!.GetValue<string>().TrimStart('/'))];
    }

    public async Task<string?> ReadAsync(string slug, string path, CancellationToken cancellationToken)
    {
        using var response = await SendAsync(
            HttpMethod.Get,
            $"{Items(slug)}?path={Uri.EscapeDataString($"/{path}")}&includeContent=true&$format=json&{Main}&{Version}",
            null,
            cancellationToken);
        if (response.StatusCode == HttpStatusCode.NotFound)
        {
            return null;
        }

        var item = await ReadJsonAsync(response, cancellationToken);
        return item["content"]?.GetValue<string>();
    }

    public async Task<IReadOnlyList<SourceFile>> ReadFolderAsync(
        string slug,
        string folder,
        CancellationToken cancellationToken)
    {
        var files = new List<SourceFile>();
        foreach (var path in await ListPathsAsync(slug, cancellationToken))
        {
            if (path.StartsWith(folder, StringComparison.Ordinal)
                && await ReadAsync(slug, path, cancellationToken) is { } content)
            {
                files.Add(new SourceFile(path, content));
            }
        }

        return files;
    }

    public async Task<IReadOnlyList<SourceFile>> ReadFolderAtAsync(
        string slug,
        string folder,
        string commit,
        CancellationToken cancellationToken)
    {
        var at = $"versionDescriptor.version={Uri.EscapeDataString(commit)}&versionDescriptor.versionType=commit";
        using var listing = await SendAsync(
            HttpMethod.Get,
            $"{Items(slug)}?scopePath={Uri.EscapeDataString($"/{folder.TrimEnd('/')}")}&recursionLevel=Full&{at}&{Version}",
            null,
            cancellationToken);
        if (listing.StatusCode == HttpStatusCode.NotFound)
        {
            return [];
        }

        var files = new List<SourceFile>();
        var items = await ReadJsonAsync(listing, cancellationToken);
        foreach (var path in Values(items)
            .Where(item => item["gitObjectType"]?.GetValue<string>() == "blob")
            .Select(item => item["path"]!.GetValue<string>().TrimStart('/'))
            .Where(path => path.StartsWith(folder, StringComparison.Ordinal)))
        {
            using var response = await SendAsync(
                HttpMethod.Get,
                $"{Items(slug)}?path={Uri.EscapeDataString($"/{path}")}&includeContent=true&$format=json&{at}&{Version}",
                null,
                cancellationToken);
            if (response.StatusCode != HttpStatusCode.NotFound
                && (await ReadJsonAsync(response, cancellationToken))["content"]?.GetValue<string>() is { } content)
            {
                files.Add(new SourceFile(path, content));
            }
        }

        return files;
    }

    public async Task<IReadOnlyList<Commit>> ListCommitsAsync(string slug, CancellationToken cancellationToken)
    {
        var commits = await CallAsync(
            HttpMethod.Get,
            $"{Repository(slug, "/commits")}?searchCriteria.itemVersion.version=main&searchCriteria.$top=100&{Version}",
            null,
            cancellationToken);
        return [.. Values(commits).Select(commit => new Commit(
            commit["commitId"]!.GetValue<string>()[..8],
            commit["comment"]!.GetValue<string>(),
            commit["author"]!["name"]!.GetValue<string>(),
            commit["author"]!["date"]!.GetValue<DateTimeOffset>(),
            commit["remoteUrl"]?.GetValue<string>()))];
    }

    public async Task<PullRequest> OpenPullRequestAsync(
        string slug,
        string branch,
        string title,
        int workItemId,
        IReadOnlyList<FileChange> changes,
        CancellationToken cancellationToken)
    {
        // A retried build finds the pull request it opened before, and continues with that one.
        if (await FindOpenPullRequestAsync(slug, branch, cancellationToken) is { } open)
        {
            return ToPullRequest(slug, open, [], await RootAsync(cancellationToken));
        }

        var existing = (await ListPathsAsync(slug, cancellationToken)).ToHashSet(StringComparer.Ordinal);
        var refs = await CallAsync(
            HttpMethod.Get, $"{Repository(slug, "/refs")}?filter=heads/main&{Version}", null, cancellationToken);
        var main = Values(refs).First()["objectId"]!.GetValue<string>();
        await CallAsync(
            HttpMethod.Post,
            $"{Repository(slug, "/refs")}?{Version}",
            new[] { new { name = $"refs/heads/{branch}", oldObjectId = EmptyCommit, newObjectId = main } },
            cancellationToken);
        var pushed = await PushAsync(slug, branch, main, $"{title}\n\nFixes #{workItemId}", changes, existing, cancellationToken);

        var pull = await CallAsync(HttpMethod.Post, $"{Repository(slug, "/pullrequests")}?{Version}", new
        {
            sourceRefName = $"refs/heads/{branch}",
            targetRefName = "refs/heads/main",
            title,
            description = $"Fixes #{workItemId}",
            workItemRefs = new[] { new { id = workItemId.ToString(System.Globalization.CultureInfo.InvariantCulture) } },
        }, cancellationToken);

        // Azure DevOps sometimes ignores workItemRefs and sometimes honours them. The link on the work
        // item is what CI checks and what closes the work item, so it is added when it is missing:
        // adding it twice is refused.
        var repository = pull["repository"]!;
        var link = $"vstfs:///Git/PullRequestId/{repository["project"]!["id"]}%2F{repository["id"]}%2F{pull["pullRequestId"]}";
        var item = await CallAsync(
            HttpMethod.Get, $"wit/workitems/{workItemId}?$expand=relations&{Version}", null, cancellationToken);
        var linked = (item["relations"]?.AsArray() ?? [])
            .Any(relation => string.Equals(relation?["url"]?.GetValue<string>(), link, StringComparison.OrdinalIgnoreCase));
        if (!linked)
        {
            await CallAsync(
                HttpMethod.Patch,
                $"wit/workitems/{workItemId}?{Version}",
                new[]
                {
                    new
                    {
                        op = "add",
                        path = "/relations/-",
                        value = new { rel = "ArtifactLink", url = link, attributes = new { name = "Pull Request" } },
                    },
                },
                cancellationToken,
                "application/json-patch+json");
        }

        // Completes by itself once the branch policies pass, and closes the work item.
        await CallAsync(
            HttpMethod.Patch,
            $"{Repository(slug, "/pullrequests")}/{pull["pullRequestId"]}?{Version}",
            new
            {
                autoCompleteSetBy = new { id = pull["createdBy"]!["id"]!.GetValue<string>() },
                completionOptions = new { deleteSourceBranch = true, transitionWorkItems = true, mergeStrategy = "squash" },
            },
            cancellationToken);
        return ToPullRequest(slug, pull, [], await RootAsync(cancellationToken), PushedCommit(pushed));
    }

    public async Task<string?> UpdatePullRequestAsync(
        string slug,
        string branch,
        string message,
        IReadOnlyList<FileChange> changes,
        CancellationToken cancellationToken)
    {
        var refs = await CallAsync(
            HttpMethod.Get,
            $"{Repository(slug, "/refs")}?filter=heads/{Uri.EscapeDataString(branch)}&{Version}",
            null,
            cancellationToken);
        var tip = Values(refs).First()["objectId"]!.GetValue<string>();
        var existing = (await ListPathsAsync(slug, branch, cancellationToken)).ToHashSet(StringComparer.Ordinal);
        var applicable = changes.Where(change => change.Content is not null || existing.Contains(change.Path)).ToList();
        return PushedCommit(await PushAsync(slug, branch, tip, message, applicable, existing, cancellationToken));
    }

    private static string? PushedCommit(JsonNode push) =>
        push["refUpdates"]?.AsArray().FirstOrDefault()?["newObjectId"]?.GetValue<string>();

    public async Task<PullRequest> GetPullRequestAsync(string slug, int id, CancellationToken cancellationToken)
    {
        var pull = await CallAsync(
            HttpMethod.Get, $"{Repository(slug, "/pullrequests")}/{id}?{Version}", null, cancellationToken);
        var problems = pull["status"]?.GetValue<string>() == "active"
            ? await ProblemsAsync(id, cancellationToken)
            : [];
        return ToPullRequest(slug, pull, problems, await RootAsync(cancellationToken));
    }

    public async Task<WorkItem> CreateAsync(
        string slug,
        string title,
        string description,
        CancellationToken cancellationToken)
    {
        var item = await CallAsync(HttpMethod.Post, $"wit/workitems/$Task?{Version}", new[]
        {
            new { op = "add", path = "/fields/System.Title", value = title },
            new { op = "add", path = "/fields/System.Description", value = HtmlEncoder.Default.Encode(description) },
            new { op = "add", path = "/fields/System.Tags", value = Tag(slug) },
        }, cancellationToken, "application/json-patch+json");
        return new WorkItem(
            item["id"]!.GetValue<int>(), title, description, WorkItemState.New,
            await WorkItemUrlAsync(item["id"]!.GetValue<int>(), cancellationToken));
    }

    public async Task<IReadOnlyList<WorkItem>> ListAsync(string slug, CancellationToken cancellationToken)
    {
        // Slugs are letters, digits and hyphens only, so this cannot break out of the query.
        var found = await CallAsync(HttpMethod.Post, $"wit/wiql?$top={MaxItems}&{Version}", new
        {
            query = "SELECT [System.Id] FROM WorkItems WHERE [System.TeamProject] = @project "
                + $"AND [System.Tags] CONTAINS '{Tag(slug)}' ORDER BY [System.Id]",
        }, cancellationToken);
        var ids = found["workItems"]!.AsArray().Select(item => item!["id"]!.GetValue<int>()).ToList();
        if (ids.Count == 0)
        {
            return [];
        }

        var categories = (await StatesAsync(cancellationToken)).ToDictionary(state => state.Name, state => state.Category);
        var items = await CallAsync(
            HttpMethod.Get,
            $"wit/workitems?ids={string.Join(',', ids)}&fields=System.Title,System.Description,System.State&{Version}",
            null,
            cancellationToken);
        var list = new List<WorkItem>();
        foreach (var item in Values(items))
        {
            var fields = item["fields"]!;
            var id = item["id"]!.GetValue<int>();
            var category = categories.GetValueOrDefault(fields["System.State"]!.GetValue<string>(), "Proposed");
            list.Add(new WorkItem(
                id,
                fields["System.Title"]!.GetValue<string>(),
                PlainText(fields["System.Description"]?.GetValue<string>()),
                category switch
                {
                    "Completed" => WorkItemState.Done,
                    "InProgress" or "Resolved" => WorkItemState.Active,
                    _ => WorkItemState.New,
                },
                await WorkItemUrlAsync(id, cancellationToken)));
        }

        return list;
    }

    public async Task SetStateAsync(string slug, int id, WorkItemState state, CancellationToken cancellationToken)
    {
        var category = state switch
        {
            WorkItemState.Done => "Completed",
            WorkItemState.Active => "InProgress",
            _ => "Proposed",
        };
        var name = (await StatesAsync(cancellationToken)).First(candidate => candidate.Category == category).Name;
        await CallAsync(
            HttpMethod.Patch,
            $"wit/workitems/{id}?{Version}",
            new[] { new { op = "add", path = "/fields/System.State", value = name } },
            cancellationToken,
            "application/json-patch+json");
    }

    public async Task<IReadOnlyList<PipelineRun>> ListRunsAsync(string slug, CancellationToken cancellationToken)
    {
        var runs = new List<PipelineRun>();
        foreach (var name in new[] { slug, $"{slug}-gitops" })
        {
            using var response = await SendAsync(HttpMethod.Get, Repository(name), null, cancellationToken);
            if (response.StatusCode == HttpStatusCode.NotFound)
            {
                continue;
            }

            var id = (await ReadJsonAsync(response, cancellationToken))["id"]!.GetValue<string>();
            var builds = await CallAsync(
                HttpMethod.Get,
                $"build/builds?repositoryId={id}&repositoryType=TfsGit&$top=20&{Version}",
                null,
                cancellationToken);
            runs.AddRange(Values(builds).Select(build => new PipelineRun(
                build["definition"]!["name"]!.GetValue<string>(),
                build["buildNumber"]!.GetValue<string>(),
                build["result"]?.GetValue<string>() ?? build["status"]!.GetValue<string>(),
                (build["startTime"] ?? build["queueTime"])!.GetValue<DateTimeOffset>(),
                build["_links"]?["web"]?["href"]?.GetValue<string>())));
        }

        return [.. runs.OrderByDescending(run => run.StartedAt)];
    }

    public async Task<LiveVersion?> GetLiveAsync(string slug, CancellationToken cancellationToken)
    {
        var gitOps = $"{slug}-gitops";
        var deployment = (await ListRunsAsync(slug, cancellationToken)).FirstOrDefault(run => run.Name == gitOps);
        if (deployment is null
            || await ReadAsync(gitOps, EnvironmentFile, cancellationToken) is not { } declared
            || ImageTag().Match(declared) is not { Success: true } match)
        {
            return null;
        }

        return new LiveVersion(
            match.Groups["version"].Value,
            deployment.Status,
            options.AppsDomain is { Length: > 0 } domain ? $"https://ca-{slug}-test.{domain}" : null);
    }

    public async Task RegisterAsync(string slug, CancellationToken cancellationToken)
    {
        const string path = "platform/projects.json";
        var current = await ReadAsync(options.PlatformRepository, path, cancellationToken)
            ?? throw new DevOpsException("The platform repository is missing.");
        var projects = JsonNode.Parse(current)!.AsArray();
        if (projects.Any(project => project!["name"]!.GetValue<string>() == slug))
        {
            return;
        }

        // The slug, not the name a person typed: this file creates Azure resources.
        projects.Add(new JsonObject
        {
            ["name"] = slug,
            ["displayName"] = slug,
            ["schema"] = slug.Replace('-', '_'),
            ["environment"] = "test",
            ["appRoles"] = new JsonArray(),
        });
        // A registration already waiting for review is not opened again, nor given a second work item.
        var branch = $"register/{slug}";
        if (await FindOpenPullRequestAsync(options.PlatformRepository, branch, cancellationToken) is not null)
        {
            return;
        }

        var item = await CreateAsync(slug, $"Register {slug}", "Create its identity, schema and sign-in.", cancellationToken);
        await OpenPullRequestAsync(
            options.PlatformRepository,
            branch,
            $"Register {slug}",
            item.Id,
            [new(path, projects.ToJsonString(Indented) + "\n")],
            cancellationToken);
    }

    public async Task<PullRequest?> DeployAsync(string slug, string version, CancellationToken cancellationToken)
    {
        var gitOps = $"{slug}-gitops";
        var current = await ReadAsync(gitOps, EnvironmentFile, cancellationToken)
            ?? throw new DevOpsException("The GitOps repository has no test environment.");
        var changed = ImageTag().Replace(current, $"param imageTag = '{version}'");
        if (changed == current)
        {
            throw new DevOpsException($"Version {version} is already declared.");
        }

        var item = await CreateAsync(slug, $"Deploy {version} to test", $"Run {version} in test.", cancellationToken);
        return await OpenPullRequestAsync(
            gitOps, $"deploy/{version}", $"Deploy {version} to test", item.Id, [new(EnvironmentFile, changed)], cancellationToken);
    }

    private static string Main => "versionDescriptor.version=main&versionDescriptor.versionType=branch";

    private static string Tag(string slug) => $"madar-{slug}";

    private static string Repository(string slug, string suffix = "") =>
        $"git/repositories/{Uri.EscapeDataString(slug)}{suffix}" + (suffix.Length == 0 ? $"?{Version}" : string.Empty);

    private static string Items(string slug) => Repository(slug, "/items");

    private static object Change(string type, string path, string content) => new
    {
        changeType = type,
        item = new { path = $"/{path}" },
        newContent = new { content, contentType = "rawtext" },
    };

    private static IEnumerable<JsonNode> Values(JsonNode list) => list["value"]!.AsArray().Select(value => value!);

    private static string PlainText(string? html) =>
        WebUtility.HtmlDecode(Tags().Replace(html ?? string.Empty, " ")).Trim();

    private async Task<JsonNode?> FindOpenPullRequestAsync(string slug, string branch, CancellationToken cancellationToken)
    {
        var source = Uri.EscapeDataString($"refs/heads/{branch}");
        var pulls = await CallAsync(
            HttpMethod.Get,
            $"{Repository(slug, "/pullrequests")}?searchCriteria.sourceRefName={source}&searchCriteria.status=active&{Version}",
            null,
            cancellationToken);
        return Values(pulls).FirstOrDefault();
    }

    private static PullRequest ToPullRequest(
        string slug,
        JsonNode pull,
        IReadOnlyList<string> problems,
        string root,
        string? head = null)
    {
        var id = pull["pullRequestId"]!.GetValue<int>();
        return new PullRequest(
            id,
            pull["title"]!.GetValue<string>(),
            pull["status"]?.GetValue<string>() switch
            {
                "completed" => PullRequestState.Merged,
                "abandoned" => PullRequestState.Abandoned,
                _ => PullRequestState.Open,
            },
            $"{root}/_git/{slug}/pullrequest/{id}",
            problems,
            head ?? pull["lastMergeSourceCommit"]?["commitId"]?.GetValue<string>(),
            pull["status"]?.GetValue<string>() == "completed"
                ? pull["lastMergeCommit"]?["commitId"]?.GetValue<string>()
                : null);
    }

    public async Task<Stream?> DownloadArtifactAsync(
        string slug,
        string commit,
        string artifact,
        CancellationToken cancellationToken)
    {
        var repository = await CallAsync(HttpMethod.Get, $"{Repository(slug)}?{Version}", null, cancellationToken);
        var builds = await CallAsync(
            HttpMethod.Get,
            $"build/builds?repositoryId={repository["id"]}&repositoryType=TfsGit&branchName=refs/heads/main"
                + $"&statusFilter=completed&resultFilter=succeeded&queryOrder=finishTimeDescending&$top=20&{Version}",
            null,
            cancellationToken);
        var build = Values(builds)
            .FirstOrDefault(candidate => candidate["sourceVersion"]?.GetValue<string>() == commit);
        if (build is null)
        {
            return null;
        }

        var response = await SendAsync(
            HttpMethod.Get,
            $"build/builds/{build["id"]}/artifacts?artifactName={Uri.EscapeDataString(artifact)}&$format=zip&{Version}",
            null,
            cancellationToken);
        if (response.StatusCode == HttpStatusCode.NotFound)
        {
            response.Dispose();
            return null;
        }

        await SucceededAsync(response, cancellationToken);
        return await response.Content.ReadAsStreamAsync(cancellationToken);
    }

    private Task<JsonNode> PushAsync(
        string slug,
        string branch,
        string tip,
        string comment,
        IReadOnlyList<FileChange> changes,
        HashSet<string> existing,
        CancellationToken cancellationToken) =>
        CallAsync(HttpMethod.Post, $"{Repository(slug, "/pushes")}?{Version}", new
        {
            refUpdates = new[] { new { name = $"refs/heads/{branch}", oldObjectId = tip } },
            commits = new[]
            {
                new
                {
                    comment,
                    changes = changes.Select(change => change.Content is null
                        ? (object)new { changeType = "delete", item = new { path = $"/{change.Path}" } }
                        : Change(existing.Contains(change.Path) ? "edit" : "add", change.Path, change.Content)),
                },
            },
        }, cancellationToken);

    /// <summary>The errors of the latest finished check of a pull request, unless a newer one is running.</summary>
    private async Task<IReadOnlyList<string>> ProblemsAsync(int pullRequest, CancellationToken cancellationToken)
    {
        var builds = await CallAsync(
            HttpMethod.Get,
            $"build/builds?branchName=refs/pull/{pullRequest}/merge&queryOrder=queueTimeDescending&$top=1&{Version}",
            null,
            cancellationToken);
        var latest = Values(builds).FirstOrDefault();
        if (latest?["result"]?.GetValue<string>() != "failed")
        {
            return [];
        }

        var timeline = await CallAsync(
            HttpMethod.Get, $"build/builds/{latest["id"]}/timeline?{Version}", null, cancellationToken);
        var errors = timeline["records"]!.AsArray()
            .SelectMany(record => record!["issues"]?.AsArray() ?? [])
            .Where(issue => issue!["type"]?.GetValue<string>() == "error")
            .Select(issue => issue!["message"]!.GetValue<string>())
            .Distinct()
            .Take(MaxProblems)
            .ToList();

        // The pipeline stops on purpose after adding a migration; the next run is already queued.
        return errors.Exists(error => error.Contains("A migration was added", StringComparison.Ordinal))
            ? []
            : errors.Count > 0 ? errors : ["The checks failed."];
    }

    private async Task<List<(string Name, string Category)>> StatesAsync(CancellationToken cancellationToken)
    {
        // State names differ between process templates; categories do not.
        var states = await CallAsync(
            HttpMethod.Get, $"wit/workitemtypes/Task/states?{Version}", null, cancellationToken);
        return [.. Values(states).Select(state =>
            (state["name"]!.GetValue<string>(), state["category"]!.GetValue<string>()))];
    }

    private Task<JsonNode> AddPolicyAsync(string type, object settings, CancellationToken cancellationToken) =>
        CallAsync(
            HttpMethod.Post,
            $"policy/configurations?{Version}",
            new { isEnabled = true, isBlocking = true, type = new { id = type }, settings },
            cancellationToken);

    private async Task<string> WorkItemUrlAsync(int id, CancellationToken cancellationToken) =>
        $"{await RootAsync(cancellationToken)}/_workitems/edit/{id}";

    private async Task<string> RootAsync(CancellationToken cancellationToken)
    {
        if (_root is null)
        {
            var organization = await db.PlatformSettings
                .AsNoTracking()
                .OrderByDescending(settings => settings.ChangedAt)
                .Select(settings => settings.DevOpsOrganization)
                .FirstOrDefaultAsync(cancellationToken)
                ?? options.Organization;
            if (string.IsNullOrEmpty(organization))
            {
                throw new DevOpsException("An administrator must set the Azure DevOps organization first.");
            }

            _root = $"https://dev.azure.com/{organization}/{Uri.EscapeDataString(options.Project)}";
        }

        return _root;
    }

    private async Task<JsonNode> CallAsync(
        HttpMethod method,
        string path,
        object? body,
        CancellationToken cancellationToken,
        string contentType = "application/json")
    {
        using var response = await SendAsync(method, path, body, cancellationToken, contentType);
        return await ReadJsonAsync(response, cancellationToken);
    }

    private async Task<HttpResponseMessage> SendAsync(
        HttpMethod method,
        string path,
        object? body,
        CancellationToken cancellationToken,
        string contentType = "application/json")
    {
        var token = await credential.GetTokenAsync(Scope, cancellationToken);
        using var request = new HttpRequestMessage(method, $"{await RootAsync(cancellationToken)}/_apis/{path}");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token.Token);
        if (body is not null)
        {
            request.Content = new StringContent(
                JsonSerializer.Serialize(body, JsonSerializerOptions.Web), Encoding.UTF8, contentType);
        }

        try
        {
            return await http.SendAsync(request, cancellationToken);
        }
        catch (HttpRequestException exception)
        {
            throw new DevOpsException("Azure DevOps could not be reached.", exception);
        }
    }

    private static async Task<JsonNode> ReadJsonAsync(HttpResponseMessage response, CancellationToken cancellationToken)
    {
        await SucceededAsync(response, cancellationToken);
        return (await response.Content.ReadFromJsonAsync<JsonNode>(cancellationToken))!;
    }

    private static async Task<bool> SucceededAsync(HttpResponseMessage response, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();

        // Azure DevOps answers an identity it does not know with a sign-in page, not with an error.
        if (response.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden
                or HttpStatusCode.Found or HttpStatusCode.NonAuthoritativeInformation)
        {
            throw new DevOpsException("Madar does not have access to the Azure DevOps organization.");
        }

        if (response.IsSuccessStatusCode)
        {
            return true;
        }

        // Its own explanation says what to fix; the status code alone does not.
        var reason = await ReasonAsync(response, cancellationToken);
        throw new DevOpsException(
            $"Azure DevOps refused the request ({(int)response.StatusCode}){(reason is null ? "." : $": {reason}")}");
    }

    private static async Task<string?> ReasonAsync(HttpResponseMessage response, CancellationToken cancellationToken)
    {
        try
        {
            var body = await response.Content.ReadFromJsonAsync<JsonNode>(cancellationToken);
            var message = body?["message"]?.GetValue<string>();
            return string.IsNullOrWhiteSpace(message) ? null : message.Length > 300 ? $"{message[..300]}…" : message;
        }
        catch (Exception exception) when (exception is JsonException or InvalidOperationException or NotSupportedException)
        {
            return null;
        }
    }

    [GeneratedRegex("<[^>]+>")]
    private static partial Regex Tags();

    [GeneratedRegex("^param imageTag = '(?<version>[^'\r\n]*)'", RegexOptions.Multiline)]
    private static partial Regex ImageTag();
}

public sealed record AzureDevOpsOptions(string Project, string PlatformRepository, string? AppsDomain, string? Organization = null);
