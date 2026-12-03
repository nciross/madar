import { Check, LayoutPanelLeft, LayoutPanelTop, Monitor, Moon, Sun } from "lucide-react";
import { type ReactNode, useState } from "react";
import { applyLayout, type Layout, storedLayout } from "../ui/Layout";
import { applyTheme, storedTheme, type Theme } from "../ui/Theme";

const layouts = [
  {
    value: "sidebar",
    label: "Left sidebar",
    icon: LayoutPanelLeft,
    hint: "Sections in a pane beside your work.",
  },
  {
    value: "top",
    label: "Top menu",
    icon: LayoutPanelTop,
    hint: "Sections as tabs under the header, more room for lists.",
  },
] as const;

const themes = [
  { value: "light", label: "Light", icon: Sun, hint: "Always light." },
  { value: "dark", label: "Dark", icon: Moon, hint: "Always dark." },
  { value: "system", label: "System", icon: Monitor, hint: "Follows your device." },
] as const;

/** Each person's choices for how Madar looks, kept on this device. */
export function PreferencesPage() {
  const [layout, setLayout] = useState<Layout>(storedLayout);
  const [theme, setTheme] = useState<Theme>(storedTheme);

  return (
    <main className="page preferences">
      <h1>Preferences</h1>
      <p className="muted">Saved on this device as soon as you choose.</p>

      {/* Only wider screens have the choice; a phone always shows sections as tabs. */}
      <fieldset className="choices layout-choices">
        <legend>
          <h2>Layout</h2>
        </legend>
        <p className="muted">On a phone, sections always show as tabs under the header.</p>
        <div className="choice-grid">
          {layouts.map((choice) => (
            <Choice
              key={choice.value}
              label={choice.label}
              hint={choice.hint}
              icon={<choice.icon aria-hidden="true" />}
              chosen={layout === choice.value}
              preview={<span className={`preview-shape layout-${choice.value}`} />}
              onChoose={() => {
                applyLayout(choice.value);
                setLayout(choice.value);
              }}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="choices">
        <legend>
          <h2>Theme</h2>
        </legend>
        <div className="choice-grid">
          {themes.map((choice) => (
            <Choice
              key={choice.value}
              label={choice.label}
              hint={choice.hint}
              icon={<choice.icon aria-hidden="true" />}
              chosen={theme === choice.value}
              preview={<span className={`preview-shape theme-${choice.value}`} />}
              onChoose={() => {
                applyTheme(choice.value);
                setTheme(choice.value);
              }}
            />
          ))}
        </div>
      </fieldset>
    </main>
  );
}

type ChoiceProps = {
  label: string;
  hint: string;
  icon: ReactNode;
  chosen: boolean;
  preview: ReactNode;
  onChoose: () => void;
};

function Choice({ label, hint, icon, chosen, preview, onChoose }: ChoiceProps) {
  return (
    <button type="button" className="choice" aria-pressed={chosen} onClick={onChoose}>
      <span className="choice-preview" aria-hidden="true">
        {preview}
      </span>
      <span className="choice-label">
        {icon}
        {label}
        {chosen && <Check className="choice-check" aria-hidden="true" />}
      </span>
      <span className="muted choice-hint">{hint}</span>
    </button>
  );
}
