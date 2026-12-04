import { ArrowRight } from "lucide-react";
import { type FormEvent, type KeyboardEvent, useState } from "react";
import { useText } from "../i18n";
import { AgentIcon, AppIcon } from "../icons/MadarIcons";
import type { Draft } from "../projects/CreateProject";

/** Where every app starts: the idea in the employee's own words, as an app or an agent. */
export function IdeaBox({ onStart }: { onStart: (idea: Draft) => void }) {
  const t = useText();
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
        {t.idea.label}
      </label>
      <textarea
        id="idea"
        rows={3}
        maxLength={500}
        value={text}
        placeholder={t.idea.placeholder}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={keyDown}
      />
      <div className="idea-box-actions">
        <fieldset className="segmented">
          <legend className="visually-hidden">{t.idea.kind}</legend>
          <button type="button" aria-pressed={!agent} onClick={() => setAgent(false)}>
            <AppIcon aria-hidden="true" />
            {t.common.app}
          </button>
          <button type="button" aria-pressed={agent} onClick={() => setAgent(true)}>
            <AgentIcon aria-hidden="true" />
            {t.common.agent}
          </button>
        </fieldset>
        <p className="muted idea-box-hint">{agent ? t.idea.agentHint : t.idea.appHint}</p>
        <button type="submit" className="button idea-box-start" disabled={!text.trim()}>
          {t.idea.start}
          <ArrowRight className="flip-rtl" aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
