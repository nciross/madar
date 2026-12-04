/** The person's colour, as in Outlook's themes. Blue is the default and needs no mark. */
export const accents = [
  "blue",
  "indigo",
  "purple",
  "pink",
  "orange",
  "green",
  "teal",
  "graphite",
] as const;

export type Accent = (typeof accents)[number];

const KEY = "madar:accent";

export const storedAccent = (): Accent => {
  const value = localStorage.getItem(KEY);
  return accents.find((accent) => accent === value) ?? "blue";
};

/** Applies the person's colour before the first render, and whenever they choose another. */
export function applyAccent(accent: Accent = storedAccent()) {
  if (accent === "blue") {
    delete document.documentElement.dataset.accent;
    localStorage.removeItem(KEY);
  } else {
    document.documentElement.dataset.accent = accent;
    localStorage.setItem(KEY, accent);
  }
}
