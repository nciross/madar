import {
  ArrowUp,
  CircleCheck,
  CircleDashed,
  CircleDot,
  Eye,
  RotateCw,
  Square,
  TriangleAlert,
} from "lucide-react";
import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from "react";
import { Mark } from "../brand/Logo";
import { useProjects } from "../projects/useProjects";
import { elapsed } from "../ui/format";
import { Skeleton } from "../ui/Skeleton";
import { type Builder, isWorking, type Run, type WorkItem } from "./types";
import { useBuilderAction, useConversation, useView } from "./useBuilder";

type Props = { builder: Builder; onShowPreview: () => void };

export function Chat({ builder, onShowPreview }: Props) {
  const conversation = useConversation(builder.id);
  const send = useBuilderAction<{ text: string }>(builder.id, "messages");
  const stop = useBuilderAction<Record<string, never>>(builder.id, "cancel");
  const [text, setText] = useState("");
  const [stopping, setStopping] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  const messages = conversation.data?.messages ?? [];
  const run = conversation.data?.run ?? null;
  const working = isWorking(run) || send.isPending;
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length, run?.step]);
  useEffect(() => {
    if (!isWorking(run)) {
      setStopping(false);
    }
  }, [run]);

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

  function draft(value: string) {
    setText(value);
    requestAnimationFrame(() => {
      field.current?.focus();
      field.current?.setSelectionRange(value.length, value.length);
    });
  }

  // Trying again sends the same request again, word for word; earlier versions prefixed it.
  const lastRequest = messages
    .findLast((message) => message.author === "Person")
    ?.text.replace(/^(Try again: )+/, "");

  return (
    <section className="chat" aria-label="Conversation with the builder">
      <div className="chat-messages">
        {conversation.isPending && <Skeleton label="Loading the conversation" />}
        {conversation.data && messages.length === 0 && <Start builder={builder} onDraft={draft} />}
        <ol className="messages" role="log" aria-live="polite" aria-label="Messages">
          {messages.map((message) => (
            <li key={message.id} className={`message message-${message.author.toLowerCase()}`}>
              <span className="visually-hidden">
                {message.author === "Person" ? "You: " : "Builder: "}
              </span>
              {message.text}
            </li>
          ))}
        </ol>
        {run && isWorking(run) && <Progress builder={builder} run={run} />}
        {run?.status === "Failed" && (
          <div className="run-error" role="alert">
            <TriangleAlert aria-hidden="true" />
            <p>{run.error ?? "The builder stopped on an error."}</p>
            {builder.isMine && lastRequest && (
              <button
                type="button"
                className="button-quiet"
                disabled={working}
                onClick={() => send.mutate({ text: lastRequest })}
              >
                <RotateCw aria-hidden="true" />
                Try again
              </button>
            )}
          </div>
        )}
        {run?.status === "Succeeded" && messages.length > 0 && (
          <button type="button" className="button-quiet chat-see" onClick={onShowPreview}>
            <Eye aria-hidden="true" />
            See it in the preview
          </button>
        )}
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
            ref={field}
            aria-label="Message to the builder"
            aria-describedby={isWorking(run) ? "composer-wait" : undefined}
            placeholder="Describe a change…"
            rows={2}
            maxLength={4000}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={keyDown}
          />
          <div className="composer-actions">
            {isWorking(run) && (
              <p id="composer-wait" className="muted composer-wait">
                You can send your next change when this one is finished.
              </p>
            )}
            {isWorking(run) ? (
              stopping ? (
                <span className="confirm-inline">
                  <span>Stop now? Finished tasks are kept.</span>
                  <button
                    type="button"
                    className="button-quiet"
                    disabled={stop.isPending || stop.isSuccess}
                    onClick={() => stop.mutate({})}
                  >
                    <Square aria-hidden="true" />
                    Stop
                  </button>
                  <button type="button" className="button-quiet" onClick={() => setStopping(false)}>
                    Keep building
                  </button>
                </span>
              ) : (
                <button type="button" className="button-quiet" onClick={() => setStopping(true)}>
                  <Square aria-hidden="true" />
                  Stop building
                </button>
              )
            ) : (
              <button type="submit" className="button" disabled={working || !text.trim()}>
                <ArrowUp aria-hidden="true" />
                Send
              </button>
            )}
          </div>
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

/** The first screen: what the owner already said the app should do, ready to send. */
function Start({ builder, onDraft }: { builder: Builder; onDraft: (text: string) => void }) {
  const projects = useProjects();
  const description = projects.data?.find((project) => project.id === builder.id)?.description;

  return (
    <div className="chat-start">
      <Mark className="chat-mark" />
      <h2>Let's build {builder.name}</h2>
      <p className="muted">
        Describe what it should do in your own words. The builder plans the work, writes the app and
        shows it in the preview.
      </p>
      {builder.isMine && description && (
        <figure className="idea-card">
          <figcaption className="muted">Your idea</figcaption>
          <blockquote>{description}</blockquote>
          <button type="button" className="button-quiet" onClick={() => onDraft(description)}>
            Start from this
          </button>
        </figure>
      )}
    </div>
  );
}

const marks = { Done: CircleCheck, Active: CircleDot, New: CircleDashed } as const;

/** What the builder is doing, task by task, in plain words. */
function Progress({ builder, run }: { builder: Builder; run: Run }) {
  const items = useView<WorkItem[]>(builder.id, "work-items");
  const open = (items.data ?? []).filter((task) => task.state !== "Done");
  const done = (items.data ?? []).length - open.length;
  const tasks = open;

  return (
    <div className="progress" role="status">
      <p className="progress-step">
        <strong>{run.step || "Planning the work"}</strong>
        <span className="muted"> · {elapsed(run.createdAt)}</span>
      </p>
      {done > 0 && (
        <p className="progress-done muted">
          <CircleCheck aria-hidden="true" />
          {done === 1 ? "1 task finished" : `${done} tasks finished`}
        </p>
      )}
      {tasks.length > 0 && (
        <ol className="progress-tasks" aria-label="Tasks">
          {tasks.map((task) => {
            const Icon = marks[task.state];
            return (
              <li key={task.id} className={`progress-task progress-${task.state.toLowerCase()}`}>
                <Icon aria-hidden="true" />
                <span>
                  {task.title}
                  <span className="visually-hidden">
                    {task.state === "Done"
                      ? ", done"
                      : task.state === "Active"
                        ? ", in progress"
                        : ", to do"}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
