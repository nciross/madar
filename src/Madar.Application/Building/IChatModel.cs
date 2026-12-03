namespace Madar.Application.Building;

public sealed record ModelReply(string Text, string Model, int InputTokens, int OutputTokens);

/// <summary>A language model that answers with one JSON object.</summary>
public interface IChatModel
{
    Task<ModelReply> AskAsync(string instructions, string input, CancellationToken cancellationToken);
}

/// <summary>A failure of the model the user can act on, with a message safe to show.</summary>
public sealed class ModelException(string message, Exception? inner = null) : Exception(message, inner);
