import { Check, LayoutPanelLeft, LayoutPanelTop, Monitor, Moon, Sun } from "lucide-react";
import { type ReactNode, useState } from "react";
import { applyLanguage, languages, useLanguage, useText } from "../i18n";
import { type Accent, accents, applyAccent, storedAccent } from "../ui/Accent";
import { applyLayout, type Layout, storedLayout } from "../ui/Layout";
import { applyTheme, storedTheme, type Theme } from "../ui/Theme";

const layouts = [
  { value: "sidebar", icon: LayoutPanelLeft },
  { value: "top", icon: LayoutPanelTop },
] as const;

const themes = [
  { value: "light", icon: Sun },
  { value: "dark", icon: Moon },
  { value: "system", icon: Monitor },
] as const;

/** Each person's choices for how Madar looks and speaks, kept on this device. */
export function PreferencesPage() {
  const t = useText();
  const language = useLanguage();
  const [layout, setLayout] = useState<Layout>(storedLayout);
  const [theme, setTheme] = useState<Theme>(storedTheme);
  const [accent, setAccent] = useState<Accent>(storedAccent);

  return (
    <main className="page preferences">
      <h1>{t.preferences.title}</h1>
      <p className="muted preferences-saved">{t.preferences.saved}</p>

      <fieldset className="choices pref-language">
        <legend>
          <h2>{t.preferences.language}</h2>
        </legend>
        <p className="muted">{t.preferences.languageHint}</p>
        <div className="language-grid">
          {languages.map((choice) => (
            <button
              key={choice.code}
              type="button"
              className="language"
              lang={choice.code}
              aria-pressed={language === choice.code}
              onClick={() => applyLanguage(choice.code, true)}
            >
              {choice.name}
              {language === choice.code && <Check className="choice-check" aria-hidden="true" />}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="choices pref-theme">
        <legend>
          <h2>{t.theme.label}</h2>
        </legend>
        <div className="choice-grid">
          {themes.map((choice) => (
            <Choice
              key={choice.value}
              label={t.theme[choice.value]}
              hint={t.theme[`${choice.value}Hint`]}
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

      <fieldset className="choices pref-colour">
        <legend>
          <h2>{t.preferences.colour}</h2>
        </legend>
        <p className="muted">{t.preferences.colourHint}</p>
        <div className="swatches">
          {accents.map((choice) => (
            <button
              key={choice}
              type="button"
              className="swatch"
              aria-pressed={accent === choice}
              aria-label={t.preferences.colours[choice]}
              title={t.preferences.colours[choice]}
              style={{ background: `var(--swatch-${choice})` }}
              onClick={() => {
                applyAccent(choice);
                setAccent(choice);
              }}
            >
              {accent === choice && <Check aria-hidden="true" />}
            </button>
          ))}
        </div>
      </fieldset>

      {/* Only wider screens have the choice; a phone always shows sections as tabs. */}
      <fieldset className="choices layout-choices pref-layout">
        <legend>
          <h2>{t.preferences.layout}</h2>
        </legend>
        <p className="muted">{t.preferences.layoutPhone}</p>
        <div className="choice-grid">
          {layouts.map((choice) => (
            <Choice
              key={choice.value}
              label={t.preferences[choice.value]}
              hint={t.preferences[`${choice.value}Hint`]}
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
