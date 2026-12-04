import { useMutation } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { type FormEvent, useState } from "react";
import { request } from "../app/api";
import { getAccessToken } from "../app/auth";
import { useText } from "../i18n";
import { AgentSpot, AppSpot } from "../icons/MadarSpots";
import type { Project } from "./types";

/** An idea typed on the home page arrives here with its kind; only the name is still missing. */
export type Draft = { description: string; agent: boolean };

type Props = { draft?: Draft; onCreated: (project: Project) => void; onCancel: () => void };

export function CreateProject({ draft, onCreated, onCancel }: Props) {
  const t = useText();
  const [name, setName] = useState("");
  const [description, setDescription] = useState(draft?.description ?? "");
  const [agent, setAgent] = useState(draft?.agent ?? false);
  const create = useMutation({
    mutationFn: () =>
      request<Project>("/api/projects", getAccessToken, {
        method: "POST",
        body: { name, description, kind: agent ? "Agent" : "App" },
      }),
    onSuccess: onCreated,
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    create.mutate();
  }

  return (
    <form className="form-stack create" onSubmit={submit}>
      <header className="create-header">
        {agent ? <AgentSpot size={56} /> : <AppSpot size={56} />}
        <span>
          <h2>{t.create.title}</h2>
          <span className="muted">{t.create.subtitle}</span>
        </span>
      </header>

      {/* App or agent: two cards, each drawn, instead of a bare switch. */}
      <fieldset className="kind-choice">
        <legend className="kind-legend">{t.create.kind}</legend>
        {(
          [
            { value: false, label: t.common.app, hint: t.create.appHint, Spot: AppSpot },
            { value: true, label: t.common.agent, hint: t.create.agentHint, Spot: AgentSpot },
          ] as const
        ).map(({ value, label, hint, Spot }) => (
          <button
            key={label}
            type="button"
            className="kind"
            aria-pressed={agent === value}
            onClick={() => setAgent(value)}
          >
            <Spot size={44} />
            <span className="kind-text">
              <strong>{label}</strong>
              <span className="muted">{hint}</span>
            </span>
          </button>
        ))}
      </fieldset>
      {agent && <p className="notice">{t.create.agentNotice}</p>}
      <label htmlFor="name">{t.create.name}</label>
      <input
        id="name"
        value={name}
        // With the idea already typed on the home page, the name is the one thing left to enter.
        // biome-ignore lint/a11y/noAutofocus: the panel opened for this field
        autoFocus={draft !== undefined}
        maxLength={60}
        required
        autoComplete="off"
        placeholder={t.create.namePlaceholder}
        onChange={(event) => setName(event.target.value)}
      />
      <label htmlFor="description">{t.create.what}</label>
      <textarea
        id="description"
        value={description}
        maxLength={500}
        rows={5}
        required
        aria-describedby="description-help"
        onChange={(event) => setDescription(event.target.value)}
      />
      <p id="description-help" className="muted field-help">
        {t.create.help}
      </p>
      <div className="actions">
        <button type="submit" className="button" disabled={create.isPending}>
          <Plus aria-hidden="true" />
          {t.create.submit}
        </button>
        <button type="button" className="button-quiet" onClick={onCancel}>
          {t.common.cancel}
        </button>
      </div>
      {create.isError && (
        <p className="error" role="alert">
          {create.error.message}
        </p>
      )}
    </form>
  );
}
