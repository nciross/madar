using Madar.Application.Common;
using Madar.Application.DevOps;
using Madar.Application.Previews;
using Madar.Domain.Building;
using Madar.Domain.Previews;
using Madar.Domain.Projects;
using Microsoft.EntityFrameworkCore;

namespace Madar.Application.Building;

/// <summary>Carries out one run: plan, work items, then one task at a time, each through its own pull request.</summary>
public sealed class BuildExecutor(
    IAppDbContext db,
    IRepositories repositories,
    IBoards boards,
    IPlatformProjects platform,
    ITemplates templates,
    BuilderAgent agent,
    IPreviewStore previews,
    TimeProvider clock)
{
    private const int Remembered = 20;
    private const int Repairs = 2;
    private const string Interrupted = "The builder was interrupted. Send your message again to continue.";

    private static readonly TimeSpan Lease = TimeSpan.FromMinutes(10);
    private static readonly TimeSpan MergeCheck = TimeSpan.FromSeconds(15);
    private static readonly TimeSpan MergeLimit = TimeSpan.FromMinutes(45);

    /// <summary>Takes the next waiting run. A run whose worker stopped is closed instead. Null when there is none.</summary>
    public async Task<BuildRun?> TakeNextAsync(CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        var run = await db.BuildRuns
            .Where(candidate => candidate.Status == BuildStatus.Queued
                || (candidate.Status == BuildStatus.Running && candidate.LeaseUntil < now))
            .OrderBy(candidate => candidate.CreatedAt)
            .FirstOrDefaultAsync(cancellationToken);
        if (run is null)
        {
            return null;
        }

        var stopped = run.Status == BuildStatus.Running;
        if (stopped)
        {
            run.Finish(BuildStatus.Failed, Interrupted, now);
        }
        else
        {
            run.Take(now + Lease);
        }

        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            return null;
        }

        return stopped ? null : run;
    }

    public async Task ExecuteAsync(BuildRun run, CancellationToken cancellationToken)
    {
        try
        {
            await BuildAsync(run, cancellationToken);
            await FinishAsync(run, BuildStatus.Succeeded, null);
        }
        catch (BuildCancelledException)
        {
            await SayAsync(run, "Stopped. The tasks already finished are kept.", CancellationToken.None);
            await FinishAsync(run, BuildStatus.Cancelled, null);
        }
        catch (Exception exception) when (exception is ModelException or DevOpsException)
        {
            await FinishAsync(run, BuildStatus.Failed, exception.Message);
        }
        catch (OperationCanceledException)
        {
            await FinishAsync(run, BuildStatus.Failed, Interrupted);
            throw;
        }
        catch (Exception)
        {
            await FinishAsync(run, BuildStatus.Failed, "Something went wrong in the builder.");
            throw;
        }
    }

    private async Task BuildAsync(BuildRun run, CancellationToken cancellationToken)
    {
        var project = await db.Projects.SingleAsync(saved => saved.Id == run.ProjectId, cancellationToken);
        await ProvisionAsync(run, project, cancellationToken);

        await StepAsync(run, "Planning", cancellationToken);
        var conversation = await db.BuildMessages
            .AsNoTracking()
            .Where(message => message.ProjectId == project.Id)
            .OrderByDescending(message => message.CreatedAt)
            .Take(Remembered)
            .Select(message => new { message.Author, message.Text })
            .ToListAsync(cancellationToken);
        conversation.Reverse();
        var (plan, usage) = await agent.PlanAsync(
            project.Name,
            project.Description,
            [.. conversation.Select(message => (message.Author == MessageAuthor.Person, message.Text))],
            await repositories.ListPathsAsync(project.Slug, cancellationToken),
            cancellationToken);
        run.Spend(usage.Model, usage.InputTokens, usage.OutputTokens);
        await SayAsync(run, plan.Reply, cancellationToken);

        var items = new List<(PlannedTask Task, WorkItem Item)>();
        foreach (var task in plan.Tasks)
        {
            items.Add((task, await boards.CreateAsync(project.Slug, task.Title, task.Description, cancellationToken)));
        }

        foreach (var (task, item) in items)
        {
            await ImplementAsync(run, project, task, item, cancellationToken);
        }
    }

    private async Task ProvisionAsync(BuildRun run, Project project, CancellationToken cancellationToken)
    {
        var app = await repositories.ExistsAsync(project.Slug, cancellationToken);
        var gitOps = await repositories.ExistsAsync($"{project.Slug}-gitops", cancellationToken);
        if (app && gitOps)
        {
            return;
        }

        await StepAsync(run, "Creating the repositories", cancellationToken);
        await platform.RegisterAsync(project.Slug, cancellationToken);
        var generated = templates.Generate(project.Slug, project.Description);
        if (!gitOps)
        {
            await repositories.CreateAsync($"{project.Slug}-gitops", generated.GitOps, cancellationToken);
        }

        if (!app)
        {
            await repositories.CreateAsync(project.Slug, generated.App, cancellationToken);
        }
    }

    private async Task ImplementAsync(
        BuildRun run,
        Project project,
        PlannedTask task,
        WorkItem item,
        CancellationToken cancellationToken)
    {
        await StepAsync(run, $"#{item.Id} {task.Title}", cancellationToken);
        await boards.SetStateAsync(project.Slug, item.Id, WorkItemState.Active, cancellationToken);
        var files = new List<SourceFile>();
        foreach (var folder in new[] { "src/", "tests/" })
        {
            files.AddRange((await repositories.ReadFolderAsync(project.Slug, folder, cancellationToken))
                .Where(file => ChangePolicy.MayWrite(file.Path)));
        }

        var implementation = await AskAsync(run, task, files, [], cancellationToken);
        await StepAsync(run, $"#{item.Id} Submitting the change", cancellationToken);
        var branch = $"task/{item.Id}-{Slug.From(task.Title)}";
        var pull = await repositories.OpenPullRequestAsync(
            project.Slug,
            branch,
            task.Title,
            item.Id,
            implementation.Changes,
            cancellationToken);
        await WroteAsync(run, branch, pull.Head, cancellationToken);
        var summary = implementation.Summary;
        for (var repair = 1; await WaitForChecksAsync(run, project, item, pull, cancellationToken) is { } failed; repair++)
        {
            if (repair > Repairs)
            {
                throw new DevOpsException($"The checks of #{item.Id} still fail: {failed.Problems[0]}");
            }

            await StepAsync(run, $"#{item.Id} Fixing what the checks found", cancellationToken);
            Apply(files, implementation.Changes);
            implementation = await AskAsync(run, task, files, failed.Problems, cancellationToken);
            var repaired = await repositories.UpdatePullRequestAsync(
                project.Slug, branch, $"Repair {task.Title}", implementation.Changes, cancellationToken);
            await WroteAsync(run, branch, repaired, cancellationToken);
            pull = failed;
            await Task.Delay(MergeCheck, clock, cancellationToken);
        }

        run.TaskEnded();
        await KeepPreviewAsync(project, pull.Id, cancellationToken);
        await SayAsync(run, $"#{item.Id} {summary}", cancellationToken);
    }

    // The merge's commit gets a saved preview once the app's pipeline has built it (SavePendingPreviews).
    private async Task KeepPreviewAsync(Project project, int pullRequest, CancellationToken cancellationToken)
    {
        if (!previews.IsAvailable)
        {
            return;
        }

        var merged = (await repositories.GetPullRequestAsync(project.Slug, pullRequest, cancellationToken)).Merged;
        if (!BuildRun.IsCommit(merged)
            || await db.PreviewVersions.AnyAsync(
                version => version.ProjectId == project.Id && version.Commit == merged, cancellationToken))
        {
            return;
        }

        db.PreviewVersions.Add(PreviewVersion.Create(project.Id, merged!, PreviewVersionKind.Merged, clock.GetUtcNow()));
    }

    // The preview shows the task's branch as soon as the AI has pushed to it, before the checks and the merge.
    private async Task WroteAsync(BuildRun run, string branch, string? commit, CancellationToken cancellationToken)
    {
        if (BuildRun.IsCommit(commit) && branch.Length <= BuildRun.MaxBranchLength)
        {
            run.Wrote(branch, commit!);
            await SaveAsync(run, cancellationToken);
        }
    }

    private async Task<Implementation> AskAsync(
        BuildRun run,
        PlannedTask task,
        IReadOnlyList<SourceFile> files,
        IReadOnlyList<string> problems,
        CancellationToken cancellationToken)
    {
        var (implementation, usage) = await agent.ImplementAsync(task, files, problems, cancellationToken);
        foreach (var reply in usage)
        {
            run.Spend(reply.Model, reply.InputTokens, reply.OutputTokens);
        }

        return implementation;
    }

    private static void Apply(List<SourceFile> files, IReadOnlyList<FileChange> changes)
    {
        foreach (var change in changes)
        {
            files.RemoveAll(file => file.Path == change.Path);
            if (change.Content is not null)
            {
                files.Add(new SourceFile(change.Path, change.Content));
            }
        }
    }

    /// <summary>Null once merged; the pull request, with its problems, when the checks failed.</summary>
    private async Task<PullRequest?> WaitForChecksAsync(
        BuildRun run,
        Project project,
        WorkItem item,
        PullRequest pull,
        CancellationToken cancellationToken)
    {
        var deadline = clock.GetUtcNow() + MergeLimit;
        while (true)
        {
            if (pull.State == PullRequestState.Merged)
            {
                return null;
            }

            if (pull.State == PullRequestState.Abandoned)
            {
                throw new DevOpsException($"The pull request for #{item.Id} was abandoned.");
            }

            if (clock.GetUtcNow() > deadline)
            {
                throw new DevOpsException($"The pull request for #{item.Id} is still waiting for its checks.");
            }

            await StepAsync(run, $"#{item.Id} Checking the change", cancellationToken);
            await Task.Delay(MergeCheck, clock, cancellationToken);
            pull = await repositories.GetPullRequestAsync(project.Slug, pull.Id, cancellationToken);
            if (pull.State == PullRequestState.Open && pull.Problems.Count > 0)
            {
                return pull;
            }
        }
    }

    private async Task StepAsync(BuildRun run, string step, CancellationToken cancellationToken)
    {
        var cancelled = await db.BuildRuns
            .AsNoTracking()
            .Where(saved => saved.Id == run.Id)
            .Select(saved => saved.CancelRequested)
            .SingleAsync(cancellationToken);
        if (cancelled)
        {
            throw new BuildCancelledException();
        }

        run.Progress(step, clock.GetUtcNow() + Lease);
        await SaveAsync(run, cancellationToken);
    }

    private async Task SayAsync(BuildRun run, string text, CancellationToken cancellationToken)
    {
        db.BuildMessages.Add(BuildMessage.Create(run.ProjectId, MessageAuthor.Builder, text, clock.GetUtcNow()));
        await SaveAsync(run, cancellationToken);
    }

    private async Task FinishAsync(BuildRun run, BuildStatus status, string? error)
    {
        run.Finish(status, error, clock.GetUtcNow());
        await SaveAsync(run, CancellationToken.None);
    }

    // The only other writer is a request to cancel; keep it and save again.
    private async Task SaveAsync(BuildRun run, CancellationToken cancellationToken)
    {
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException exception)
        {
            foreach (var entry in exception.Entries)
            {
                var saved = await entry.GetDatabaseValuesAsync(cancellationToken)
                    ?? throw new InvalidOperationException("The run was deleted.", exception);
                entry.OriginalValues.SetValues(saved);
                if (saved.GetValue<bool>(nameof(BuildRun.CancelRequested)))
                {
                    run.RequestCancel();
                }
            }

            await db.SaveChangesAsync(cancellationToken);
        }
    }

    private sealed class BuildCancelledException : Exception;
}
