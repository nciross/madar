import { X } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";
import { useText } from "../i18n";

export type Toast = {
  id: number;
  text: string;
  tone?: "error";
  action?: { label: string; run: () => void };
};

const LIFETIME_MS = 8000;

let toasts: Toast[] = [];
let next = 1;
const listeners = new Set<() => void>();

function publish(list: Toast[]) {
  toasts = list;
  for (const listener of listeners) {
    listener();
  }
}

/** Tells the person what just happened, with an optional way to undo it. */
export function toast(text: string, options: Omit<Toast, "id" | "text"> = {}) {
  publish([...toasts.slice(-2), { id: next++, text, ...options }]);
}

const dismiss = (id: number) => publish(toasts.filter((item) => item.id !== id));

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** One polite live region for the whole app, so screen readers hear every message once. */
export function Toasts() {
  const list = useSyncExternalStore(subscribe, () => toasts);

  return (
    <div className="toasts" role="status" aria-live="polite">
      {list.map((item) => (
        <ToastItem key={item.id} item={item} />
      ))}
    </div>
  );
}

function ToastItem({ item }: { item: Toast }) {
  const t = useText();
  useEffect(() => {
    const timer = setTimeout(() => dismiss(item.id), LIFETIME_MS);
    return () => clearTimeout(timer);
  }, [item.id]);

  return (
    <p className={item.tone === "error" ? "toast toast-error" : "toast"}>
      <span>{item.text}</span>
      {item.action && (
        <button
          type="button"
          className="toast-action"
          onClick={() => {
            dismiss(item.id);
            item.action?.run();
          }}
        >
          {item.action.label}
        </button>
      )}
      <button
        type="button"
        className="toast-close"
        aria-label={t.common.dismiss}
        onClick={() => dismiss(item.id)}
      >
        <X aria-hidden="true" />
      </button>
    </p>
  );
}
