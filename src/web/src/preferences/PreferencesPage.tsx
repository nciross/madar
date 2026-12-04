import { Check, LayoutPanelLeft, LayoutPanelTop, Monitor, Moon, Sun } from "lucide-react";
import { type ReactNode, useState } from "react";
import { applyLanguage, type Language, languages, useLanguage, useText } from "../i18n";
import { type Accent, accents, applyAccent, storedAccent } from "../ui/Accent";
import {
  type Accessibility,
  applyAccessibility,
  deviceWantsLessMotion,
  deviceWantsMoreContrast,
  storedAccessibility,
  type TextSize,
  textSizes,
} from "../ui/Accessibility";
import { applyLayout, type Layout, storedLayout } from "../ui/Layout";
import { Switch } from "../ui/Switch";
import { applyTheme, storedTheme, type Theme } from "../ui/Theme";

const themes = [
  { value: "system", icon: Monitor },
  { value: "light", icon: Sun },
  { value: "dark", icon: Moon },
] as const;

const layouts = [
  { value: "sidebar", icon: LayoutPanelLeft },
  { value: "top", icon: LayoutPanelTop },
] as const;

/**
 * Each person's choices for how Madar looks, speaks and reads, kept on this device. Grouped in
 * cards as in the settings of Edge or Windows: each row names a setting and what it does on the
 * left, its control on the right. Accessibility starts from what the device already asks for.
 */
export function PreferencesPage() {
  const t = useText();
  const language = useLanguage();
  const [layout, setLayout] = useState<Layout>(storedLayout);
  const [theme, setTheme] = useState<Theme>(storedTheme);
  const [accent, setAccent] = useState<Accent>(storedAccent);
  const [access, setAccess] = useState<Accessibility>(storedAccessibility);
  const deviceStill = deviceWantsLessMotion();
  const deviceContrast = deviceWantsMoreContrast();

  function change(next: Partial<Accessibility>) {
    const choices = { ...access, ...next };
    applyAccessibility(choices);
    setAccess(choices);
  }

  return (
    <main className="page preferences">
      <header className="preferences-header">
        <h1>{t.preferences.title}</h1>
        <p className="muted">{t.preferences.saved}</p>
      </header>

      <section className="settings-group" aria-labelledby="group-appearance">
        <h2 id="group-appearance">{t.preferences.appearance}</h2>
        <div className="settings-card">
          <Setting
            id="pref-language"
            title={t.preferences.language}
            hint={t.preferences.languageHint}
          >
            <select
              className="setting-select"
              aria-labelledby="pref-language"
              value={language}
              onChange={(event) => applyLanguage(event.target.value as Language, true)}
            >
              {languages.map((choice) => (
                <option key={choice.code} value={choice.code} lang={choice.code}>
                  {choice.name}
                </option>
              ))}
            </select>
          </Setting>

          <Setting id="pref-theme" title={t.theme.label} hint={t.preferences.themeHint}>
            <Segmented
              choices={themes.map((choice) => ({
                value: choice.value,
                label: t.theme[choice.value],
                icon: <choice.icon aria-hidden="true" />,
              }))}
              chosen={theme}
              onChoose={(value) => {
                applyTheme(value);
                setTheme(value);
              }}
            />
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
            <Segmented
              choices={layouts.map((choice) => ({
                value: choice.value,
                label: t.preferences[choice.value],
                icon: <choice.icon aria-hidden="true" />,
              }))}
              chosen={layout}
              onChoose={(value) => {
                applyLayout(value);
                setLayout(value);
              }}
            />
          </Setting>
        </div>
      </section>

      <section className="settings-group" aria-labelledby="group-accessibility">
        <h2 id="group-accessibility">{t.preferences.accessibility}</h2>
        <div className="settings-card">
          <Setting
            id="pref-focus"
            title={t.preferences.strongFocus}
            hint={t.preferences.strongFocusHint}
          >
            <Switch
              label={t.preferences.strongFocus}
              hideLabel
              checked={access.strongFocus}
              onChange={(strongFocus) => change({ strongFocus })}
            />
          </Setting>

          <Setting id="pref-text" title={t.preferences.textSize} hint={t.preferences.textSizeHint}>
            <select
              className="setting-select"
              aria-labelledby="pref-text"
              value={access.textSize}
              onChange={(event) => change({ textSize: event.target.value as TextSize })}
            >
              {textSizes.map((size) => (
                <option key={size} value={size}>
                  {size}%
                </option>
              ))}
            </select>
          </Setting>

          <Setting
            id="pref-motion"
            title={t.preferences.lessMotion}
            hint={deviceStill ? t.preferences.lessMotionDevice : t.preferences.lessMotionHint}
          >
            <Switch
              label={t.preferences.lessMotion}
              hideLabel
              checked={deviceStill || access.lessMotion}
              disabled={deviceStill}
              onChange={(lessMotion) => change({ lessMotion })}
            />
          </Setting>

          <Setting
            id="pref-contrast"
            title={t.preferences.moreContrast}
            hint={
              deviceContrast ? t.preferences.moreContrastDevice : t.preferences.moreContrastHint
            }
          >
            <Switch
              label={t.preferences.moreContrast}
              hideLabel
              checked={deviceContrast || access.moreContrast}
              disabled={deviceContrast}
              onChange={(moreContrast) => change({ moreContrast })}
            />
          </Setting>

          <Setting
            id="pref-links"
            title={t.preferences.underlineLinks}
            hint={t.preferences.underlineLinksHint}
          >
            <Switch
              label={t.preferences.underlineLinks}
              hideLabel
              checked={access.underlineLinks}
              onChange={(underlineLinks) => change({ underlineLinks })}
            />
          </Setting>
        </div>
      </section>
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

/** One setting: its name and what it does, then its control, grouped under that name. */
function Setting({ id, title, hint, className, children }: SettingProps) {
  return (
    <div className={["setting", className].filter(Boolean).join(" ")}>
      <div className="setting-label">
        <h3 id={id}>{title}</h3>
        {hint && <p className="muted">{hint}</p>}
      </div>
      <fieldset className="setting-control" aria-labelledby={id}>
        {children}
      </fieldset>
    </div>
  );
}

type SegmentedProps<T extends string> = {
  choices: { value: T; label: string; icon: ReactNode }[];
  chosen: T;
  onChoose: (value: T) => void;
};

/** A few exclusive choices side by side, as in Edge's appearance setting. */
function Segmented<T extends string>({ choices, chosen, onChoose }: SegmentedProps<T>) {
  return (
    <div className="seg">
      {choices.map((choice) => (
        <button
          key={choice.value}
          type="button"
          aria-pressed={chosen === choice.value}
          onClick={() => onChoose(choice.value)}
        >
          {choice.icon}
          {choice.label}
        </button>
      ))}
    </div>
  );
}
