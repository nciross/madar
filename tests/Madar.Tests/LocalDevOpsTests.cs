using Madar.Application.DevOps;
using Madar.Infrastructure.DevOps;
using Xunit;

namespace Madar.Tests;

public sealed class LocalDevOpsTests
{
    private readonly LocalDevOps _devOps =
        new(Path.Combine(Path.GetTempPath(), "madar-tests", Guid.NewGuid().ToString("N")), TimeProvider.System);

    private static CancellationToken Cancellation => TestContext.Current.CancellationToken;

    [Fact]
    public async Task A_pull_request_changes_main_and_closes_its_work_item()
    {
        await _devOps.CreateAsync("demo", [new("README.md", "one"), new("src/old.txt", "old")], Cancellation);
        var item = await _devOps.CreateAsync("demo", "Change it", "Details", Cancellation);

        var pull = await _devOps.OpenPullRequestAsync(
            "demo", "task/1-change", "Change it", item.Id,
            [new("README.md", "two"), new("src/new.txt", "new"), new("src/old.txt", null)], Cancellation);

        Assert.Equal(PullRequestState.Merged, pull.State);
        Assert.Equal("two", await _devOps.ReadAsync("demo", "README.md", Cancellation));
        Assert.Equal(["README.md", "src/new.txt"], await _devOps.ListPathsAsync("demo", Cancellation));
        Assert.Equal(WorkItemState.Done, Assert.Single(await _devOps.ListAsync("demo", Cancellation)).State);
        Assert.Equal(2, (await _devOps.ListCommitsAsync("demo", Cancellation)).Count);
    }

    [Fact]
    public async Task A_folder_reads_as_it_was_at_a_task_commit()
    {
        await _devOps.CreateAsync("demo", [new("src/web/src/App.tsx", "one"), new("README.md", "r")], Cancellation);
        var first = await _devOps.OpenPullRequestAsync(
            "demo", "task/1-a", "A", (await _devOps.CreateAsync("demo", "A", "a", Cancellation)).Id,
            [new("src/web/src/App.tsx", "two"), new("src/web/src/Page.tsx", "page")], Cancellation);
        await _devOps.OpenPullRequestAsync(
            "demo", "task/2-b", "B", (await _devOps.CreateAsync("demo", "B", "b", Cancellation)).Id,
            [new("src/web/src/App.tsx", "three")], Cancellation);

        var files = await _devOps.ReadFolderAtAsync("demo", "src/web/src/", first.Head!, Cancellation);

        Assert.Equal(
            [("src/web/src/App.tsx", "two"), ("src/web/src/Page.tsx", "page")],
            files.Select(file => (file.Path, file.Content)).OrderBy(file => file.Path));
    }

    [Theory]
    [InlineData("--output=/tmp/x")]
    [InlineData("main")]
    [InlineData("HEAD~1")]
    public async Task Only_a_full_commit_id_reaches_git(string commit)
    {
        await _devOps.CreateAsync("demo", [new("README.md", "one")], Cancellation);

        await Assert.ThrowsAsync<DevOpsException>(() => _devOps.ReadFolderAtAsync("demo", "src/", commit, Cancellation));
    }

    [Theory]
    [InlineData("../outside.txt")]
    [InlineData(".git/config")]
    public async Task Paths_outside_the_working_files_are_refused(string path)
    {
        await _devOps.CreateAsync("demo", [new("README.md", "one")], Cancellation);

        await Assert.ThrowsAsync<DevOpsException>(() => _devOps.ReadAsync("demo", path, Cancellation));
    }

    [Fact]
    public async Task It_claims_no_pipeline_and_no_deployment()
    {
        Assert.Empty(await _devOps.ListRunsAsync("demo", Cancellation));
        Assert.Null(await _devOps.DeployAsync("demo", "0.1.1", Cancellation));
    }
}
