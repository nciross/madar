import { type MouseEvent, type ReactNode, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { lessMotion } from "../ui/Accessibility";

const changed = "madar:navigate";

function subscribe(notify: () => void) {
  window.addEventListener("popstate", notify);
  window.addEventListener(changed, notify);
  return () => {
    window.removeEventListener("popstate", notify);
    window.removeEventListener(changed, notify);
  };
}

export const usePath = () => useSyncExternalStore(subscribe, () => window.location.pathname);

export function navigate(path: string) {
  const move = () => {
    window.history.pushState(null, "", path);
    flushSync(() => window.dispatchEvent(new Event(changed)));
  };

  const still = lessMotion();
  if (still || path === window.location.pathname || !document.startViewTransition) {
    move();
  } else {
    document.startViewTransition(move);
  }
}

type LinkProps = {
  to: string;
  current?: boolean;
  className?: string;
  /** Accessible name, for a link that shows only an icon. */
  label?: string;
  /** A tooltip, for a link shown as its icon only. */
  title?: string;
  children: ReactNode;
};

/** A real link, so opening in a new tab still works. */
export function Link({ to, current, className, label, title, children }: LinkProps) {
  function follow(event: MouseEvent) {
    if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey) {
      event.preventDefault();
      navigate(to);
    }
  }

  return (
    <a
      href={to}
      className={className}
      aria-label={label}
      title={title}
      aria-current={current ? "page" : undefined}
      onClick={follow}
    >
      {children}
    </a>
  );
}
