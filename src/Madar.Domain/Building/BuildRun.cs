namespace Madar.Domain.Building;

public enum BuildStatus
{
    Queued,
    Running,
    Succeeded,
    Failed,
    Cancelled,
}

/// <summary>One request to the builder, and the record of what happened.</summary>
public sealed class BuildRun
{
    public const int MaxErrorLength = 500;
    public const int MaxStepLength = 200;
    public const int MaxBranchLength = 200;
    public const int CommitLength = 40;

    private BuildRun(Guid id, Guid projectId, string requestedBy, DateTimeOffset createdAt)
    {
        Id = id;
        ProjectId = projectId;
        RequestedBy = requestedBy;
        CreatedAt = createdAt;
    }

    public Guid Id { get; }

    public Guid ProjectId { get; }

    public string RequestedBy { get; }

    public DateTimeOffset CreatedAt { get; }

    public BuildStatus Status { get; private set; } = BuildStatus.Queued;

    public string Step { get; private set; } = string.Empty;

    public string? Error { get; private set; }

    public string? Model { get; private set; }

    public int InputTokens { get; private set; }

    public int OutputTokens { get; private set; }

    public bool CancelRequested { get; private set; }

    public DateTimeOffset? LeaseUntil { get; private set; }

    public DateTimeOffset? FinishedAt { get; private set; }

    /// <summary>The task branch the AI is writing, for the preview of work in progress. Null outside a task.</summary>
    public string? PreviewBranch { get; private set; }

    /// <summary>The last commit the AI pushed to <see cref="PreviewBranch"/>.</summary>
    public string? PreviewCommit { get; private set; }

    /// <summary>Changes with every save, so two workers cannot both take a run.</summary>
    public int Version { get; private set; }

    public static BuildRun Create(Guid projectId, string requestedBy, DateTimeOffset now)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(requestedBy);
        return new BuildRun(Guid.CreateVersion7(now), projectId, requestedBy, now);
    }

    public void Take(DateTimeOffset leaseUntil)
    {
        Status = BuildStatus.Running;
        LeaseUntil = leaseUntil;
        Version++;
    }

    public void Progress(string step, DateTimeOffset leaseUntil)
    {
        Step = Cut(step, MaxStepLength);
        LeaseUntil = leaseUntil;
        Version++;
    }

    public void Spend(string model, int inputTokens, int outputTokens)
    {
        Model = model;
        InputTokens += inputTokens;
        OutputTokens += outputTokens;
        Version++;
    }

    public void RequestCancel()
    {
        CancelRequested = true;
        Version++;
    }

    /// <summary>A full commit id: 40 lowercase hexadecimal characters.</summary>
    public static bool IsCommit(string? commit) =>
        commit is { Length: CommitLength } && commit.All(char.IsAsciiHexDigitLower);

    /// <summary>The AI pushed a commit to a task branch: the preview can show it before the merge.</summary>
    public void Wrote(string branch, string commit)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(branch);
        if (branch.Length > MaxBranchLength)
        {
            throw new ArgumentException($"A branch name has at most {MaxBranchLength} characters.", nameof(branch));
        }

        if (!IsCommit(commit))
        {
            throw new ArgumentException("A commit is 40 lowercase hexadecimal characters.", nameof(commit));
        }

        PreviewBranch = branch;
        PreviewCommit = commit;
        Version++;
    }

    /// <summary>The task ended: the preview goes back to the main branch.</summary>
    public void TaskEnded()
    {
        PreviewBranch = null;
        PreviewCommit = null;
        Version++;
    }

    public void Finish(BuildStatus status, string? error, DateTimeOffset now)
    {
        Status = status;
        Error = error is null ? null : Cut(error, MaxErrorLength);
        Step = string.Empty;
        PreviewBranch = null;
        PreviewCommit = null;
        LeaseUntil = null;
        FinishedAt = now;
        Version++;
    }

    private static string Cut(string text, int length) => text.Length > length ? text[..length] : text;
}
