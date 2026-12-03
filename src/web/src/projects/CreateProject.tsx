import { useMutation } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { type FormEvent, useState } from "react";
import { request } from "../app/api";
import { getAccessToken } from "../app/auth";
import { Switch } from "../ui/Switch";
import type { Project } from "./types";

type Props = { onCreated: (project: Project) => void; onCancel: () => void };

export function CreateProject({ onCreated, onCancel }: Props) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [agent, setAgent] = useState(false);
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
      <h2>New project</h2>
      <Switch
        label="Create an agent instead of an app"
        off="App"
        on="Agent"
        checked={agent}
        onChange={setAgent}
      />
      {agent && (
        <p className="notice">
          You can create an agent and share it now. Its workflow editor is coming; until then only
          apps have a builder.
        </p>
      )}
      <label htmlFor="name">Name</label>
      <input
        id="name"
        value={name}
        maxLength={60}
        required
        autoComplete="off"
        onChange={(event) => setName(event.target.value)}
      />
      <label htmlFor="description">What should it do?</label>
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
        In your own words, for example: “Let people request leave and see whether it is approved.”
        The builder starts from this.
      </p>
      <div className="actions">
        <button type="submit" className="button" disabled={create.isPending}>
          <Plus aria-hidden="true" />
          Create project
        </button>
        <button type="button" className="button-quiet" onClick={onCancel}>
          Cancel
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
