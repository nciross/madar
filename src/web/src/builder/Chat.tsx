import { ArrowUp, Bot, Square, TriangleAlert } from "lucide-react";
import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from "react";
import { Skeleton } from "../ui/Skeleton";
import { type Builder, isWorking, type Run } from "./types";
import { useBuilderAction, useConversation } from "./useBuilder";

const ideas = [
  "Let people request leave and see their requests",
  "Add a status to each note",
  "Show the newest item first, with a search",
];

export function Chat({ builder }: { builder: Builder }) {
  const conversation = useConversation(builder.id);
  const send = useBuilderAction<{ text: string }>(builder.id, "messages");
  const stop = useBuilderAction<Record<string, never>>(builder.id, "cancel");
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);

  const messages = conversation.data?.messages ?? [];
  const run = conversation.data?.run ?? null;
  const working = isWorking(run) || send.isPending;
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length, run?.step]);

  function submit(event?: FormEvent) {
    event?.preventDefault();
    const value = text.trim();
    if (value && !working) {
      send.mutate({ text: value }, { onSuccess: () => setText("") });
    }
  }

  function keyDown(event: KeyboardEvent) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <section className="chat" aria-label="Conversation with the builder">
      <div className="chat-messages">
        {conversation.isPending && <Skeleton label="Loading the conversation" />}
        {conversation.data && messages.length === 0 && (
          <div className="chat-start">
            <Bot aria-hidden="true" />
            <h2>What should {builder.name} do?</h2>
            <p className="muted">Describe it in your own words. The builder writes the app.</p>
            {builder.isMine && (
              <ul className="ideas">
                {ideas.map((idea) => (
                  <li key={idea}>
                    <button type="button" className="idea" onClick={() => setText(idea)}>
                      {idea}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        <ol className="messages">
          {messages.map((message) => (
            <li key={message.id} className={`message message-${message.author.toLowerCase()}`}>
              <span className="visually-hidden">
                {message.author === "Person" ? "Person: " : "Builder: "}
              </span>
              {message.text}
            </li>
          ))}
        </ol>
        {run && <Progress run={run} />}
        {conversation.isError && (
          <p className="error" role="alert">
            {conversation.error.message}
          </p>
        )}
        <div ref={end} />
      </div>

      {builder.isMine ? (
        <form className="composer" onSubmit={submit}>
          <textarea
            aria-label="Message to the builder"
            placeholder="Describe a change…"
            rows={2}
            maxLength={4000}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={keyDown}
          />
          {isWorking(run) ? (
            <button
              type="button"
              className="button"
              disabled={stop.isPending || stop.isSuccess}
              onClick={() => stop.mutate({})}
            >
              <Square aria-hidden="true" />
              Stop
            </button>
          ) : (
            <button type="submit" className="button" disabled={working || !text.trim()}>
              <ArrowUp aria-hidden="true" />
              Send
            </button>
          )}
          {(send.error ?? stop.error) && (
            <p className="error" role="alert">
              {(send.error ?? stop.error)?.message}
            </p>
          )}
        </form>
      ) : (
        <p className="composer muted">Only the owner can ask for changes.</p>
      )}
    </section>
  );
}

function Progress({ run }: { run: Run }) {
  if (isWorking(run)) {
    return (
      <p className="progress" role="status">
        <span className="progress-dot" />
        {run.step || "Starting"}
      </p>
    );
  }
  return run.status === "Failed" ? (
    <p className="error run-error" role="alert">
      <TriangleAlert aria-hidden="true" />
      {run.error}
    </p>
  ) : null;
}
