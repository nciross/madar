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
import { useText } from "../i18n";
import { useProjects } from "../projects/useProjects";
import { elapsed } from "../ui/format";
import { Skeleton } from "../ui/Skeleton";
import { type Builder, isWorking, type Run, type WorkItem } from "./types";
import { useBuilderAction, useConversation, useView } from "./useBuilder";

type Props = { builder: Builder; onShowPreview: () => void };

export function Chat({ builder, onShowPreview }: Props) {
  const t = useText();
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
    <section className="chat" aria-label={t.chat.label}>
      <div className="chat-messages">
        {conversation.isPending && <Skeleton label={t.chat.loading} />}
        {conversation.data && messages.length === 0 && <Start builder={builder} onDraft={draft} />}
        <ol className="messages" role="log" aria-live="polite" aria-label={t.chat.messages}>
          {messages.map((message, index) => (
            <li
              key={message.id}
              className={`message-row message-row-${message.author.toLowerCase()}`}
            >
              {/* The robot shows once, beside the last of the studio's messages in a row. */}
              {message.author !== "Person" &&
                (messages[index + 1]?.author === message.author ? (
                  <span className="message-mark" />
                ) : (
                  <Mark className="message-mark" />
                ))}
              <div className={`message message-${message.author.toLowerCase()}`} dir="auto">
                <span className="visually-hidden">
                  {message.author === "Person" ? t.chat.fromYou : t.chat.fromStudio}
                </span>
                {message.text}
              </div>
            </li>
          ))}
        </ol>
        {run && isWorking(run) && <Progress builder={builder} run={run} />}
        {run?.status === "Failed" && (
          <div className="run-error" role="alert">
            <TriangleAlert aria-hidden="true" />
            <p>{run.error ?? t.chat.failed}</p>
            {builder.isMine && lastRequest && (
              <button
                type="button"
                className="button-quiet"
                disabled={working}
                onClick={() => send.mutate({ text: lastRequest })}
              >
                <RotateCw aria-hidden="true" />
                {t.chat.tryAgain}
              </button>
            )}
          </div>
        )}
        {run?.status === "Succeeded" && messages.length > 0 && (
          <button type="button" className="button-quiet chat-see" onClick={onShowPreview}>
            <Eye aria-hidden="true" />
            {t.chat.seePreview}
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
            aria-label={t.chat.field}
            aria-describedby={isWorking(run) ? "composer-wait" : undefined}
            placeholder={t.chat.placeholder}
            rows={2}
            maxLength={4000}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={keyDown}
          />
          <div className="composer-actions">
            {isWorking(run) && (
              <p id="composer-wait" className="muted composer-wait">
                {t.chat.wait}
              </p>
            )}
            {isWorking(run) ? (
              stopping ? (
                <span className="confirm-inline">
                  <span>{t.chat.stopQuestion}</span>
                  <button
                    type="button"
                    className="button-quiet"
                    disabled={stop.isPending || stop.isSuccess}
                    onClick={() => stop.mutate({})}
                  >
                    <Square aria-hidden="true" />
                    {t.chat.stop}
                  </button>
                  <button type="button" className="button-quiet" onClick={() => setStopping(false)}>
                    {t.chat.keepBuilding}
                  </button>
                </span>
              ) : (
                <button type="button" className="button-quiet" onClick={() => setStopping(true)}>
                  <Square aria-hidden="true" />
                  {t.chat.stopBuilding}
                </button>
              )
            ) : (
              <button type="submit" className="button" disabled={working || !text.trim()}>
                <ArrowUp aria-hidden="true" />
                {t.chat.send}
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
        <p className="composer muted">{t.chat.ownerOnly}</p>
      )}
    </section>
  );
}

/** The first screen: what the owner already said the app should do, ready to send. */
function Start({ builder, onDraft }: { builder: Builder; onDraft: (text: string) => void }) {
  const t = useText();
  const projects = useProjects();
  const description = projects.data?.find((project) => project.id === builder.id)?.description;

  return (
    <div className="chat-start">
      <Mark className="chat-mark" />
      <h2>{t.chat.letsBuild(builder.name)}</h2>
      <p className="muted">{t.chat.intro}</p>
      {builder.isMine && description && (
        <figure className="idea-card">
          <figcaption className="muted">{t.chat.yourIdea}</figcaption>
          <blockquote dir="auto">{description}</blockquote>
          <button type="button" className="button-quiet" onClick={() => onDraft(description)}>
            {t.chat.startFrom}
          </button>
        </figure>
      )}
    </div>
  );
}

const marks = { Done: CircleCheck, Active: CircleDot, New: CircleDashed } as const;

/** What the studio is doing, task by task, in plain words. */
function Progress({ builder, run }: { builder: Builder; run: Run }) {
  const t = useText();
  const items = useView<WorkItem[]>(builder.id, "work-items");
  const open = (items.data ?? []).filter((task) => task.state !== "Done");
  const done = (items.data ?? []).length - open.length;
  const tasks = open;

  return (
    <div className="progress" role="status">
      <p className="progress-step">
        <strong>{run.step || t.chat.planning}</strong>
        <span className="muted"> · {elapsed(run.createdAt)}</span>
      </p>
      {done > 0 && (
        <p className="progress-done muted">
          <CircleCheck aria-hidden="true" />
          {t.chat.finished(done)}
        </p>
      )}
      {tasks.length > 0 && (
        <ol className="progress-tasks" aria-label={t.chat.tasks}>
          {tasks.map((task) => {
            const Icon = marks[task.state];
            return (
              <li key={task.id} className={`progress-task progress-${task.state.toLowerCase()}`}>
                <Icon aria-hidden="true" />
                <span>
                  {task.title}
                  <span className="visually-hidden">
                    {task.state === "Done"
                      ? t.chat.done
                      : task.state === "Active"
                        ? t.chat.active
                        : t.chat.todo}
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
