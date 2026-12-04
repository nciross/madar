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

/**
 * Each person's choices for how Madar looks and speaks, kept on this device. One row per
 * setting, as in the settings of Windows or Outlook: its name and what it does on the left, the
 * choices on the right.
 */
export function PreferencesPage() {
  const t = useText();
  const language = useLanguage();
  const [layout, setLayout] = useState<Layout>(storedLayout);
  const [theme, setTheme] = useState<Theme>(storedTheme);
  const [accent, setAccent] = useState<Accent>(storedAccent);

  return (
    <main className="page preferences">
      <header className="preferences-header">
        <h1>{t.preferences.title}</h1>
        <p className="muted">{t.preferences.saved}</p>
      </header>

      <Setting id="pref-language" title={t.preferences.language} hint={t.preferences.languageHint}>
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
      </Setting>

      <Setting id="pref-theme" title={t.theme.label}>
        <div className="choice-grid">
          {themes.map((choice) => (
            <Choice
              key={choice.value}
              label={t.theme[choice.value]}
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
      </Setting>

      <Setting id="pref-colour" title={t.preferences.colour} hint={t.preferences.colourHint}>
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
      </Setting>

      {/* Only wider screens have the choice; a phone always shows sections as tabs. */}
      <Setting
        id="pref-layout"
        title={t.preferences.layout}
        hint={t.preferences.layoutPhone}
        className="layout-choices"
      >
        <div className="choice-grid">
          {layouts.map((choice) => (
            <Choice
              key={choice.value}
              label={t.preferences[choice.value]}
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
      </Setting>
    </main>
  );
}

type SettingProps = {
  id: string;
  title: string;
  hint?: string;
  className?: string;
  children: ReactNode;
};

/** One setting: its name and what it does, then its choices, grouped under that name. */
function Setting({ id, title, hint, className, children }: SettingProps) {
  return (
    <section className={["setting", className].filter(Boolean).join(" ")} aria-labelledby={id}>
      <div className="setting-label">
        <h2 id={id}>{title}</h2>
        {hint && <p className="muted">{hint}</p>}
      </div>
      <fieldset className="setting-control" aria-labelledby={id}>
        {children}
      </fieldset>
    </section>
  );
}

type ChoiceProps = {
  label: string;
  icon: ReactNode;
  chosen: boolean;
  preview: ReactNode;
  onChoose: () => void;
};

function Choice({ label, icon, chosen, preview, onChoose }: ChoiceProps) {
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
    </button>
  );
}
