import { useMutation } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { type FormEvent, useState } from "react";
import { request } from "../app/api";
import { getAccessToken } from "../app/auth";
import { useText } from "../i18n";
import { Switch } from "../ui/Switch";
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
    <form className="form-stack" onSubmit={submit}>
      <h2>{t.create.title}</h2>
      <Switch
        label={t.create.agentSwitch}
        off={t.common.app}
        on={t.common.agent}
        checked={agent}
        onChange={setAgent}
      />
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
