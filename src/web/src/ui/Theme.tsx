import { Monitor, Moon, Sun } from "lucide-react";
import { useState } from "react";

export type Theme = "light" | "dark" | "system";

const KEY = "madar:theme";

export const storedTheme = (): Theme => {
  const value = localStorage.getItem(KEY);
  return value === "light" || value === "dark" ? value : "system";
};

/** Applies the person's choice before the first render. "system" follows the device. */
export function applyTheme(theme: Theme = storedTheme()) {
  if (theme === "system") {
    delete document.documentElement.dataset.theme;
    localStorage.removeItem(KEY);
  } else {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(KEY, theme);
  }
}

const choices = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

/** Light, dark, or whatever the device uses. */
export function ThemeSwitch() {
  const [theme, setTheme] = useState<Theme>(storedTheme);

  return (
    <fieldset className="theme-switch">
      <legend className="visually-hidden">Theme</legend>
      {choices.map((choice) => (
        <button
          key={choice.value}
          type="button"
          aria-pressed={theme === choice.value}
          aria-label={`${choice.label} theme`}
          title={`${choice.label} theme`}
          onClick={() => {
            applyTheme(choice.value);
            setTheme(choice.value);
          }}
        >
          <choice.icon aria-hidden="true" />
          <span>{choice.label}</span>
        </button>
      ))}
    </fieldset>
  );
}
