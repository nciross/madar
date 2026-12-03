const relative = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
const date = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "5 minutes ago" or "yesterday" within a week, then a date such as "Dec 2, 2026". */
export function when(value: string | Date, now = Date.now()): string {
  const time = new Date(value).getTime();
  const gap = time - now;
  const size = Math.abs(gap);
  if (size < MINUTE) {
    return "just now";
  }
  if (size < HOUR) {
    return relative.format(Math.round(gap / MINUTE), "minute");
  }
  if (size < DAY) {
    return relative.format(Math.round(gap / HOUR), "hour");
  }
  if (size < 7 * DAY) {
    return relative.format(Math.round(gap / DAY), "day");
  }
  return date.format(time);
}

/** A calendar date, such as "Dec 2, 2026". */
export const day = (value: string | Date) => date.format(new Date(value));

/** How long something has been running, such as "3 min". */
export function elapsed(since: string, now = Date.now()): string {
  const minutes = Math.max(0, Math.floor((now - new Date(since).getTime()) / MINUTE));
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

const runStates: Record<string, string> = {
  succeeded: "Ready",
  failed: "Failed",
  canceled: "Canceled",
  inProgress: "Running",
  notStarted: "Waiting",
  partiallySucceeded: "Finished with warnings",
};

/** A pipeline result in plain words. */
export const runState = (status: string) => runStates[status] ?? status;
