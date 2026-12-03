using System.Collections.Concurrent;
using Madar.Application.Building;

namespace Madar.Tests;

/// <summary>Stands in for the AI service in tests. It gives the answers it was told to give, in order.</summary>
public sealed class ScriptedModel : IChatModel
{
    private readonly ConcurrentQueue<string> _answers = new();

    public ConcurrentQueue<string> Inputs { get; } = new();

    /// <summary>When set, an answer waits for it, so a test can act while a run is active.</summary>
    public TaskCompletionSource? Gate { get; set; }

    public ScriptedModel Answer(string json)
    {
        _answers.Enqueue(json);
        return this;
    }

    public async Task<ModelReply> AskAsync(string instructions, string input, CancellationToken cancellationToken)
    {
        Inputs.Enqueue(input);
        if (Gate is { } gate)
        {
            await gate.Task.WaitAsync(cancellationToken);
        }

        return _answers.TryDequeue(out var answer)
            ? new ModelReply(answer, "scripted", 10, 5)
            : throw new ModelException("The script has no more answers.");
    }
}
