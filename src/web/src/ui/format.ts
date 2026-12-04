import { locale, text } from "../i18n";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// One formatter per language, made the first time it is needed.
const relatives = new Map<string, Intl.RelativeTimeFormat>();
const dates = new Map<string, Intl.DateTimeFormat>();

function relative() {
  const tag = locale();
  let formatter = relatives.get(tag);
  if (!formatter) {
    formatter = new Intl.RelativeTimeFormat(tag, { numeric: "auto" });
    relatives.set(tag, formatter);
  }
  return formatter;
}

function date() {
  const tag = locale();
  let formatter = dates.get(tag);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(tag, { dateStyle: "medium" });
    dates.set(tag, formatter);
  }
  return formatter;
}

/** "5 minutes ago" or "yesterday" within a week, then a date such as "Dec 2, 2026". */
export function when(value: string | Date, now = Date.now()): string {
  const time = new Date(value).getTime();
  const gap = time - now;
  const size = Math.abs(gap);
  if (size < MINUTE) {
    return text().time.justNow;
  }
  if (size < HOUR) {
    return relative().format(Math.round(gap / MINUTE), "minute");
  }
  if (size < DAY) {
    return relative().format(Math.round(gap / HOUR), "hour");
  }
  if (size < 7 * DAY) {
    return relative().format(Math.round(gap / DAY), "day");
  }
  return date().format(time);
}

/** A calendar date, such as "Dec 2, 2026". */
export const day = (value: string | Date) => date().format(new Date(value));

/** How long something has been running, such as "3 min". */
export function elapsed(since: string, now = Date.now()): string {
  const minutes = Math.max(0, Math.floor((now - new Date(since).getTime()) / MINUTE));
  const { time } = text();
  return minutes < 60 ? time.minutes(minutes) : time.hours(Math.floor(minutes / 60), minutes % 60);
}

/** A pipeline result in plain words. */
export const runState = (status: string) => text().runs[status] ?? status;
