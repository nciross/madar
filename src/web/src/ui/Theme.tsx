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
