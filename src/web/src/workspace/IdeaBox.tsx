import { AppWindow, ArrowRight, Bot } from "lucide-react";
import { type FormEvent, type KeyboardEvent, useState } from "react";
import type { Draft } from "../projects/CreateProject";

/** Where every app starts: the idea in the employee's own words, as an app or an agent. */
export function IdeaBox({ onStart }: { onStart: (idea: Draft) => void }) {
  const [text, setText] = useState("");
  const [agent, setAgent] = useState(false);

  function submit(event?: FormEvent) {
    event?.preventDefault();
    const description = text.trim();
    if (description) {
      onStart({ description, agent });
    }
  }

  function keyDown(event: KeyboardEvent) {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <form className="idea-box" onSubmit={submit}>
      <label htmlFor="idea" className="visually-hidden">
        Your idea
      </label>
      <textarea
        id="idea"
        rows={3}
        maxLength={500}
        value={text}
        placeholder="Describe your idea in your own words. For example: let people book the training room and see who else is coming."
        onChange={(event) => setText(event.target.value)}
        onKeyDown={keyDown}
      />
      <div className="idea-box-actions">
        <fieldset className="segmented">
          <legend className="visually-hidden">Build</legend>
          <button type="button" aria-pressed={!agent} onClick={() => setAgent(false)}>
            <AppWindow aria-hidden="true" />
            App
          </button>
          <button type="button" aria-pressed={agent} onClick={() => setAgent(true)}>
            <Bot aria-hidden="true" />
            Agent
          </button>
        </fieldset>
        <p className="muted idea-box-hint">
          {agent
            ? "Agents are kept with your idea until their workflow editor arrives."
            : "Next, name it. The builder then writes it and shows it running."}
        </p>
        <button type="submit" className="button idea-box-start" disabled={!text.trim()}>
          Start
          <ArrowRight aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
