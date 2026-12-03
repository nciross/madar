using Madar.Application.Building;
using Madar.Application.DevOps;
using Madar.Domain.Building;
using Madar.Domain.Projects;
using Madar.Infrastructure.Persistence;
using Madar.Infrastructure.Templates;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace Madar.Tests;

/// <summary>What happens when the checks of a pull request fail, as they can in Azure DevOps.</summary>
public sealed class RepairTests : IDisposable
{
    private const string OneTask = """{ "reply": "Ok", "tasks": [ { "title": "Add a page", "description": "x" } ] }""";

    private readonly AppDbContext _db = new(new DbContextOptionsBuilder<AppDbContext>()
        .UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);

    private readonly ScriptedModel _model = new();

    [Fact]
    public async Task Failed_checks_are_repaired_on_the_same_branch()
    {
        _model.Answer(OneTask).Answer(Change("broken")).Answer(Change("fixed"));
        var checks = new FailingChecks(failures: 1);

        var run = await Build(checks);

        Assert.Equal(BuildStatus.Succeeded, run.Status);
        Assert.Equal("fixed", Assert.Single(Assert.Single(checks.Repairs)).Content);
        Assert.Contains("error CS1002", _model.Inputs.Last(), StringComparison.Ordinal);
        Assert.Contains("broken", _model.Inputs.Last(), StringComparison.Ordinal);
    }

    [Fact]
    public async Task It_gives_up_after_two_repairs_and_says_why()
    {
        _model.Answer(OneTask).Answer(Change("a")).Answer(Change("b")).Answer(Change("c"));
        var checks = new FailingChecks(failures: 9);

        var run = await Build(checks);

        Assert.Equal(BuildStatus.Failed, run.Status);
        Assert.Contains("error CS1002", run.Error, StringComparison.Ordinal);
        Assert.Equal(2, checks.Repairs.Count);
    }

    public void Dispose() => _db.Dispose();

    private static string Change(string content) =>
        $$"""{ "summary": "Done", "changes": [ { "path": "src/web/src/a/A.tsx", "content": "{{content}}" } ] }""";

    private async Task<BuildRun> Build(FailingChecks checks)
    {
        var now = DateTimeOffset.UtcNow;
        var project = Project.Create("demo", "Demo", "A demo", ProjectKind.App, "alice", now);
        _db.Projects.Add(project);
        _db.BuildMessages.Add(BuildMessage.Create(project.Id, MessageAuthor.Person, "Add a page", now));
        _db.BuildRuns.Add(BuildRun.Create(project.Id, "alice", now));
        await _db.SaveChangesAsync(TestContext.Current.CancellationToken);
        var executor = new BuildExecutor(
            _db, checks, checks, checks, new TemplateGenerator(), new BuilderAgent(_model), new ImpatientClock());

        var run = await executor.TakeNextAsync(TestContext.Current.CancellationToken);
        await executor.ExecuteAsync(run!, TestContext.Current.CancellationToken);
        return run!;
    }

    /// <summary>A clock whose waits are over at once.</summary>
    private sealed class ImpatientClock : TimeProvider
    {
        public override ITimer CreateTimer(TimerCallback callback, object? state, TimeSpan dueTime, TimeSpan period) =>
            base.CreateTimer(callback, state, dueTime > TimeSpan.Zero ? TimeSpan.FromMilliseconds(1) : dueTime, period);
    }

    private sealed class FailingChecks(int failures) : IRepositories, IBoards, IPlatformProjects
    {
        private int _failuresLeft = failures;

        public List<IReadOnlyList<FileChange>> Repairs { get; } = [];

        public Task<bool> ExistsAsync(string slug, CancellationToken cancellationToken) => Task.FromResult(true);

        public Task CreateAsync(string slug, IReadOnlyList<SourceFile> files, CancellationToken cancellationToken) =>
            throw new NotSupportedException();

        public Task<IReadOnlyList<string>> ListPathsAsync(string slug, CancellationToken cancellationToken) =>
            Task.FromResult<IReadOnlyList<string>>([]);

        public Task<string?> ReadAsync(string slug, string path, CancellationToken cancellationToken) =>
            Task.FromResult<string?>(null);

        public Task<IReadOnlyList<SourceFile>> ReadFolderAsync(string slug, string folder, CancellationToken cancellationToken) =>
            Task.FromResult<IReadOnlyList<SourceFile>>([]);

        public Task<IReadOnlyList<Commit>> ListCommitsAsync(string slug, CancellationToken cancellationToken) =>
            Task.FromResult<IReadOnlyList<Commit>>([]);

        public Task<PullRequest> OpenPullRequestAsync(
            string slug,
            string branch,
            string title,
            int workItemId,
            IReadOnlyList<FileChange> changes,
            CancellationToken cancellationToken) => Pull(PullRequestState.Open);

        public Task UpdatePullRequestAsync(
            string slug,
            string branch,
            string message,
            IReadOnlyList<FileChange> changes,
            CancellationToken cancellationToken)
        {
            Repairs.Add(changes);
            return Task.CompletedTask;
        }

        public Task<PullRequest> GetPullRequestAsync(string slug, int id, CancellationToken cancellationToken) =>
            _failuresLeft-- > 0 ? Pull(PullRequestState.Open, "error CS1002: ; expected") : Pull(PullRequestState.Merged);

        public Task<WorkItem> CreateAsync(string slug, string title, string description, CancellationToken cancellationToken) =>
            Task.FromResult(new WorkItem(1, title, description, WorkItemState.New, null));

        public Task<IReadOnlyList<WorkItem>> ListAsync(string slug, CancellationToken cancellationToken) =>
            Task.FromResult<IReadOnlyList<WorkItem>>([]);

        public Task SetStateAsync(string slug, int id, WorkItemState state, CancellationToken cancellationToken) =>
            Task.CompletedTask;

        public Task RegisterAsync(string slug, CancellationToken cancellationToken) => Task.CompletedTask;

        private static Task<PullRequest> Pull(PullRequestState state, params string[] problems) =>
            Task.FromResult(new PullRequest(1, "T", state, null, problems));
    }
}
