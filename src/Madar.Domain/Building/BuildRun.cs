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

    public void Finish(BuildStatus status, string? error, DateTimeOffset now)
    {
        Status = status;
        Error = error is null ? null : Cut(error, MaxErrorLength);
        Step = string.Empty;
        LeaseUntil = null;
        FinishedAt = now;
        Version++;
    }

    private static string Cut(string text, int length) => text.Length > length ? text[..length] : text;
}
