using System.Collections.Concurrent;
using System.Diagnostics;
using System.Globalization;
using System.Text.Json;
using Madar.Application.DevOps;

namespace Madar.Infrastructure.DevOps;

/// <summary>
/// Development only: real git repositories and a board in a folder on this machine.
/// It runs no pipeline and deploys nothing, and says so.
/// </summary>
public sealed class LocalDevOps(string root, TimeProvider clock) : IConnections, IRepositories, IBoards, IPipelines, IPlatformProjects
{
    private static readonly ConcurrentDictionary<string, SemaphoreSlim> Locks = new();

    public Task<Connection> GetAsync(CancellationToken cancellationToken) =>
        Task.FromResult(new Connection("Local folder", IsLocal: true, Url: null));

    public Task<bool> ExistsAsync(string slug, CancellationToken cancellationToken) =>
        Task.FromResult(Directory.Exists(Path.Combine(Repository(slug), ".git")));

    public Task CreateAsync(string slug, IReadOnlyList<SourceFile> files, CancellationToken cancellationToken) =>
        Locked(slug, async () =>
        {
            var repository = Repository(slug);
            Directory.CreateDirectory(repository);
            await Git(repository, cancellationToken, "init", "--initial-branch=main");
            await Git(repository, cancellationToken, "config", "core.autocrlf", "false");
            foreach (var file in files)
            {
                await WriteAsync(repository, file.Path, file.Content, cancellationToken);
            }

            await Git(repository, cancellationToken, "add", "--all", "--force");
            await Commit(repository, "Create the project from the Madar template", cancellationToken);
            return true;
        });

    public Task<IReadOnlyList<string>> ListPathsAsync(string slug, CancellationToken cancellationToken) =>
        Locked<IReadOnlyList<string>>(slug, async () =>
            Lines(await Git(Repository(slug), cancellationToken, "ls-tree", "-r", "--name-only", "-z", "main"), '\0'));

    public Task<string?> ReadAsync(string slug, string path, CancellationToken cancellationToken) =>
        Locked(slug, async () =>
        {
            var full = Inside(Repository(slug), path);
            return File.Exists(full) ? await File.ReadAllTextAsync(full, cancellationToken) : null;
        });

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

    public Task<IReadOnlyList<SourceFile>> ReadFolderAtAsync(
        string slug,
        string folder,
        string commit,
        CancellationToken cancellationToken)
    {
        // Only a full commit id reaches git, so it can never be read as an option or a range.
        if (!Madar.Domain.Building.BuildRun.IsCommit(commit))
        {
            throw new DevOpsException("A commit is 40 lowercase hexadecimal characters.");
        }

        return Locked<IReadOnlyList<SourceFile>>(slug, async () =>
        {
            var repository = Repository(slug);
            var paths = Lines(
                await Git(repository, cancellationToken, "ls-tree", "-r", "--name-only", "-z", commit, "--", folder),
                '\0');
            var files = new List<SourceFile>();
            foreach (var path in paths.Where(path => path.StartsWith(folder, StringComparison.Ordinal)))
            {
                files.Add(new SourceFile(path, await Git(repository, cancellationToken, "show", $"{commit}:{path}")));
            }

            return files;
        });
    }

    public Task<IReadOnlyList<Commit>> ListCommitsAsync(string slug, CancellationToken cancellationToken) =>
        Locked<IReadOnlyList<Commit>>(slug, async () =>
        {
            var log = await Git(
                Repository(slug), cancellationToken, "log", "--first-parent", "-n", "100", "--format=%h%x1f%s%x1f%an%x1f%aI");
            return Lines(log, '\n')
                .Select(line => line.Split('\u001f'))
                .Select(part => new Commit(
                    part[0], part[1], part[2], DateTimeOffset.Parse(part[3], CultureInfo.InvariantCulture), Url: null))
                .ToList();
        });

    public Task<PullRequest> OpenPullRequestAsync(
        string slug,
        string branch,
        string title,
        int workItemId,
        IReadOnlyList<FileChange> changes,
        CancellationToken cancellationToken) =>
        Locked(slug, async () =>
        {
            var repository = Repository(slug);
            await Git(repository, cancellationToken, "checkout", "-B", branch, "main");
            string head;
            try
            {
                foreach (var change in changes)
                {
                    if (change.Content is null)
                    {
                        File.Delete(Inside(repository, change.Path));
                    }
                    else
                    {
                        await WriteAsync(repository, change.Path, change.Content, cancellationToken);
                    }
                }

                await Git(repository, cancellationToken, "add", "--all", "--force");
                await Commit(repository, $"{title}\n\nFixes #{workItemId}", cancellationToken);
                head = (await Git(repository, cancellationToken, "rev-parse", "HEAD")).Trim();
            }
            finally
            {
                await Git(repository, CancellationToken.None, "reset", "--hard");
                await Git(repository, CancellationToken.None, "checkout", "main");
            }

            // Nobody reviews on this machine, so the pull request is merged at once and its work item is closed.
            await Git(
                repository, cancellationToken, [.. Identity, "merge", "--no-ff", "-m", $"{title} (#{workItemId})", branch]);
            var merged = (await Git(repository, cancellationToken, "rev-parse", "HEAD")).Trim();
            var board = await LoadAsync(slug, cancellationToken);
            var pull = new PullRequest(
                board.Pulls.Count + 1, title, PullRequestState.Merged, Url: null, Problems: [], Head: head, Merged: merged);
            board.Pulls.Add(pull);
            SetState(board, workItemId, WorkItemState.Done);
            await SaveAsync(slug, board, cancellationToken);
            return pull;
        });

    // A local pull request is merged when it opens, so there is never one to update.
    public Task<string?> UpdatePullRequestAsync(
        string slug,
        string branch,
        string message,
        IReadOnlyList<FileChange> changes,
        CancellationToken cancellationToken) =>
        throw new DevOpsException("The pull request is already merged.");

    public Task<PullRequest> GetPullRequestAsync(string slug, int id, CancellationToken cancellationToken) =>
        Locked(slug, async () =>
            (await LoadAsync(slug, cancellationToken)).Pulls.Find(pull => pull.Id == id)
            ?? throw new DevOpsException("The pull request does not exist."));

    public Task<WorkItem> CreateAsync(
        string slug,
        string title,
        string description,
        CancellationToken cancellationToken) =>
        Locked(slug, async () =>
        {
            var board = await LoadAsync(slug, cancellationToken);
            var item = new WorkItem(board.Items.Count + 1, title, description, WorkItemState.New, Url: null);
            board.Items.Add(item);
            await SaveAsync(slug, board, cancellationToken);
            return item;
        });

    public Task<IReadOnlyList<WorkItem>> ListAsync(string slug, CancellationToken cancellationToken) =>
        Locked<IReadOnlyList<WorkItem>>(slug, async () => (await LoadAsync(slug, cancellationToken)).Items);

    public Task SetStateAsync(string slug, int id, WorkItemState state, CancellationToken cancellationToken) =>
        Locked(slug, async () =>
        {
            var board = await LoadAsync(slug, cancellationToken);
            SetState(board, id, state);
            await SaveAsync(slug, board, cancellationToken);
            return true;
        });

    public Task<IReadOnlyList<PipelineRun>> ListRunsAsync(string slug, CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<PipelineRun>>([]);

    public Task<LiveVersion?> GetLiveAsync(string slug, CancellationToken cancellationToken) =>
        Task.FromResult<LiveVersion?>(null);

    public Task RegisterAsync(string slug, CancellationToken cancellationToken) => Task.CompletedTask;

    public Task<PullRequest?> DeployAsync(string slug, string version, CancellationToken cancellationToken) =>
        Task.FromResult<PullRequest?>(null);

    // No pipelines run on this machine, so none publishes an artifact.
    public Task<Stream?> DownloadArtifactAsync(
        string slug,
        string commit,
        string artifact,
        CancellationToken cancellationToken) =>
        Task.FromResult<Stream?>(null);

    private static readonly string[] Identity =
        ["-c", "user.name=Madar builder", "-c", "user.email=builder@madar.invalid"];

    private static void SetState(Board board, int id, WorkItemState state)
    {
        var index = board.Items.FindIndex(item => item.Id == id);
        if (index < 0)
        {
            throw new DevOpsException("The work item does not exist.");
        }

        board.Items[index] = board.Items[index] with { State = state };
    }

    private static Task<string> Commit(string repository, string message, CancellationToken cancellationToken) =>
        Git(repository, cancellationToken, [.. Identity, "commit", "--quiet", "-m", message]);

    private static async Task WriteAsync(string repository, string path, string content, CancellationToken cancellationToken)
    {
        var full = Inside(repository, path);
        Directory.CreateDirectory(Path.GetDirectoryName(full)!);
        await File.WriteAllTextAsync(full, content, cancellationToken);
    }

    private static string Inside(string repository, string path)
    {
        var full = Path.GetFullPath(Path.Combine(repository, path));
        var git = Path.Combine(repository, ".git");
        if (!full.StartsWith(repository + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase)
            || full.StartsWith(git + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
        {
            throw new DevOpsException("The path is outside the repository.");
        }

        return full;
    }

    private static List<string> Lines(string text, char separator) =>
        [.. text.Split(separator, StringSplitOptions.RemoveEmptyEntries)];

    private static async Task<string> Git(string folder, CancellationToken cancellationToken, params string[] arguments)
    {
        var start = new ProcessStartInfo("git")
        {
            WorkingDirectory = folder,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            StandardOutputEncoding = System.Text.Encoding.UTF8,
        };
        start.ArgumentList.Add("-c");
        start.ArgumentList.Add("core.hooksPath=/dev/null");
        foreach (var argument in arguments)
        {
            start.ArgumentList.Add(argument);
        }

        using var process = Process.Start(start) ?? throw new DevOpsException("git could not be started.");
        var output = process.StandardOutput.ReadToEndAsync(cancellationToken);
        var error = process.StandardError.ReadToEndAsync(cancellationToken);
        await process.WaitForExitAsync(cancellationToken);
        return process.ExitCode == 0
            ? await output
            : throw new DevOpsException($"git {arguments[0]} failed: {(await error).Trim()}");
    }

    private static async Task<T> Locked<T>(string slug, Func<Task<T>> work)
    {
        var gate = Locks.GetOrAdd(slug, _ => new SemaphoreSlim(1, 1));
        await gate.WaitAsync();
        try
        {
            return await work();
        }
        finally
        {
            gate.Release();
        }
    }

    private string Repository(string slug) => Path.Combine(Path.GetFullPath(root), slug, "repository");

    private string BoardFile(string slug) => Path.Combine(Path.GetFullPath(root), slug, "board.json");

    private async Task<Board> LoadAsync(string slug, CancellationToken cancellationToken) =>
        File.Exists(BoardFile(slug))
            ? JsonSerializer.Deserialize<Board>(await File.ReadAllTextAsync(BoardFile(slug), cancellationToken))!
            : new Board([], [], clock.GetUtcNow());

    private async Task SaveAsync(string slug, Board board, CancellationToken cancellationToken)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(BoardFile(slug))!);
        await File.WriteAllTextAsync(BoardFile(slug), JsonSerializer.Serialize(board), cancellationToken);
    }

    private sealed record Board(List<WorkItem> Items, List<PullRequest> Pulls, DateTimeOffset CreatedAt);
}
