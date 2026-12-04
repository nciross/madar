/**
 * Each person's accessibility choices, kept on this device and applied as marks on the page's root,
 * so the stylesheet does the rest (no inline styles: the content security policy forbids them).
 * Every choice starts from what the browser and the device already ask for: less motion and more
 * contrast are on by themselves when the device asks, and the person can add them when it does not.
 */
export const textSizes = ["90", "100", "110", "125", "150"] as const;
export type TextSize = (typeof textSizes)[number];

export type Accessibility = {
  /** A thick outline around whatever has the keyboard's focus. */
  strongFocus: boolean;
  /** Text size, in percent of the browser's own size, which already follows the person's zoom. */
  textSize: TextSize;
  lessMotion: boolean;
  moreContrast: boolean;
  underlineLinks: boolean;
};

const KEY = "madar:accessibility";

const defaults: Accessibility = {
  strongFocus: false,
  textSize: "100",
  lessMotion: false,
  moreContrast: false,
  underlineLinks: false,
};

export const deviceWantsLessMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const deviceWantsMoreContrast = () => window.matchMedia("(prefers-contrast: more)").matches;

export function storedAccessibility(): Accessibility {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    if (typeof value !== "object" || value === null) {
      return defaults;
    }
    const saved = value as Partial<Record<keyof Accessibility, unknown>>;
    return {
      strongFocus: saved.strongFocus === true,
      textSize: textSizes.find((size) => size === saved.textSize) ?? defaults.textSize,
      lessMotion: saved.lessMotion === true,
      moreContrast: saved.moreContrast === true,
      underlineLinks: saved.underlineLinks === true,
    };
  } catch {
    return defaults;
  }
}

/** Applies the person's choices; a choice left as it was leaves no mark. */
export function applyAccessibility(choices: Accessibility = storedAccessibility()) {
  const root = document.documentElement.dataset;
  const mark = (name: string, value: string | false) => {
    if (value) {
      root[name] = value;
    } else {
      delete root[name];
    }
  };
  mark("focus", choices.strongFocus && "strong");
  mark("text", choices.textSize !== "100" && choices.textSize);
  mark("motion", choices.lessMotion && "reduce");
  mark("contrast", choices.moreContrast && "more");
  mark("links", choices.underlineLinks && "underline");

  const changed = (Object.keys(defaults) as (keyof Accessibility)[]).some(
    (key) => choices[key] !== defaults[key],
  );
  if (changed) {
    localStorage.setItem(KEY, JSON.stringify(choices));
  } else {
    localStorage.removeItem(KEY);
  }
}

/** Whether movement should be kept still: the device asks for it, or the person chose it here. */
export const lessMotion = () =>
  deviceWantsLessMotion() || document.documentElement.dataset.motion === "reduce";

/** Like the reduced-motion media query, with the person's own choice added; for animations in code. */
export function stillness() {
  const device = window.matchMedia("(prefers-reduced-motion: reduce)");
  return {
    get matches() {
      return lessMotion();
    },
    addEventListener: (type: "change", listener: () => void) =>
      device.addEventListener(type, listener),
    removeEventListener: (type: "change", listener: () => void) =>
      device.removeEventListener(type, listener),
  };
}
