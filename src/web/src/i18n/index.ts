import { useSyncExternalStore } from "react";
import { ar } from "./ar";
import { en, type Messages } from "./en";
import { es } from "./es";
import { fr } from "./fr";
import { zh } from "./zh";

export type { Messages } from "./en";

/** Each language in its own name, so a person finds theirs whatever is showing. */
export const languages = [
  { code: "en", name: "English" },
  { code: "fr", name: "Français" },
  { code: "es", name: "Español" },
  { code: "ar", name: "العربية" },
  { code: "zh", name: "中文" },
] as const;

export type Language = (typeof languages)[number]["code"];

const catalogs: Record<Language, Messages> = { en, fr, es, ar, zh };

// Dates and numbers follow the language; Arabic keeps the digits used in versions and data.
const locales: Record<Language, string> = {
  en: "en",
  fr: "fr",
  es: "es",
  ar: "ar-u-nu-latn",
  zh: "zh-CN",
};

const KEY = "madar:language";
const isLanguage = (value: unknown): value is Language =>
  languages.some((language) => language.code === value);

let current: Language = "en";
const listeners = new Set<() => void>();

/** The person's choice on this device, else the first of the device's languages Madar speaks. */
export function storedLanguage(): Language {
  const chosen = typeof localStorage === "undefined" ? null : localStorage.getItem(KEY);
  if (isLanguage(chosen)) {
    return chosen;
  }
  const device = typeof navigator === "undefined" ? [] : (navigator.languages ?? []);
  for (const tag of device) {
    const base = tag.toLowerCase().split("-")[0];
    if (isLanguage(base)) {
      return base;
    }
  }
  return "en";
}

/**
 * Shows Madar in a language: its words, its dates, and its direction, right to left for Arabic.
 * Remembered on this device only when the person chooses it.
 */
export function applyLanguage(language: Language = storedLanguage(), remember = false) {
  current = language;
  if (remember) {
    localStorage.setItem(KEY, language);
  }
  if (typeof document !== "undefined") {
    document.documentElement.lang = language === "zh" ? "zh-CN" : language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }
  for (const listener of listeners) {
    listener();
  }
}

/** The words in the current language, for code outside a component, such as a toast. */
export const text = (): Messages => catalogs[current];

/** The locale for dates and numbers in the current language. */
export const locale = (): string => locales[current];

export const currentLanguage = (): Language => current;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The words in the current language; the component shows the new ones when it changes. */
export function useText(): Messages {
  return useSyncExternalStore(subscribe, text);
}

/** The current language, following changes. */
export function useLanguage(): Language {
  return useSyncExternalStore(subscribe, currentLanguage);
}
