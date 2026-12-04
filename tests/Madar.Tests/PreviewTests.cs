using Madar.Domain.Building;
using Xunit;

namespace Madar.Tests;

public sealed class PreviewTests
{
    private const string Commit = "0123456789abcdef0123456789abcdef01234567";
    private static readonly DateTimeOffset Now = new(2026, 12, 5, 9, 0, 0, TimeSpan.Zero);

    [Fact]
    public void A_run_remembers_the_commit_the_AI_wrote_until_the_task_ends()
    {
        var run = BuildRun.Create(Guid.NewGuid(), "user-1", Now);

        run.Wrote("task/412-add-booking-form", Commit);

        Assert.Equal("task/412-add-booking-form", run.PreviewBranch);
        Assert.Equal(Commit, run.PreviewCommit);

        run.TaskEnded();

        Assert.Null(run.PreviewBranch);
        Assert.Null(run.PreviewCommit);
    }

    [Fact]
    public void Finishing_a_run_clears_the_work_in_progress()
    {
        var run = BuildRun.Create(Guid.NewGuid(), "user-1", Now);
        run.Wrote("task/412-add-booking-form", Commit);

        run.Finish(BuildStatus.Failed, "stopped", Now);

        Assert.Null(run.PreviewBranch);
        Assert.Null(run.PreviewCommit);
    }

    [Theory]
    [InlineData("0123456789ABCDEF0123456789ABCDEF01234567")]
    [InlineData("0123456789abcdef")]
    [InlineData("0123456789abcdef0123456789abcdef0123456z")]
    [InlineData("../../etc/passwd/0123456789abcdef01234567")]
    public void Only_a_full_commit_id_is_kept(string commit)
    {
        var run = BuildRun.Create(Guid.NewGuid(), "user-1", Now);

        Assert.Throws<ArgumentException>(() => run.Wrote("task/1-a", commit));
        Assert.Null(run.PreviewCommit);
    }

    [Fact]
    public void A_branch_name_has_a_limit()
    {
        var run = BuildRun.Create(Guid.NewGuid(), "user-1", Now);

        Assert.Throws<ArgumentException>(() => run.Wrote(new string('a', BuildRun.MaxBranchLength + 1), Commit));
    }
}
