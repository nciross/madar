// Runs inside the preview's sandboxed frame. Bundled on its own, as a classic script.
import * as query from "@tanstack/react-query";
import * as react from "react";
import * as jsx from "react/jsx-runtime";
import * as reactDom from "react-dom";
import * as client from "react-dom/client";
import { createTemporaryApi } from "./temporaryApi";

type Bundle = { type: "madar:render"; js: string; css: string };
type Server = { type: "madar:server"; ready: boolean };

const tell = (type: string, message = "") => window.parent.postMessage({ type, message }, "*");

// Until the studio says the project's whole app is ready, calls go to temporary data in this page. Then
// they go to the app itself, through this frame's own preview host (/p/{ticket}/api/...), the only address
// its policy lets it reach. A frame served by Madar itself never gets there.
const temporary = createTemporaryApi();
const network = window.fetch.bind(window);
const base = location.pathname.startsWith("/p/") ? location.pathname.replace(/\/$/, "") : undefined;
let server = false;

function previewFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = new URL(input instanceof Request ? input.url : String(input), location.href);
  if (server && base && url.origin === location.origin && url.pathname.startsWith("/api/")) {
    return network(`${base}${url.pathname}${url.search}`, init);
  }
  return temporary(input, init);
}

Object.assign(window, {
  madarVendor: {
    react,
    "react-dom": reactDom,
    "react-dom/client": client,
    "react/jsx-runtime": jsx,
    "@tanstack/react-query": query,
  },
  fetch: previewFetch,
});

window.addEventListener("error", (event) => tell("madar:error", event.message));
window.addEventListener("unhandledrejection", (event) =>
  tell("madar:error", String(event.reason instanceof Error ? event.reason.message : event.reason)),
);

// Each version replaces the previous one's styles and script; the app renders again into the same root.
let style: HTMLStyleElement | undefined;
let script: HTMLScriptElement | undefined;

window.addEventListener("message", (event: MessageEvent<Bundle | Server>) => {
  if (event.source !== window.parent) {
    return;
  }
  if (event.data?.type === "madar:server") {
    if (server !== event.data.ready) {
      server = Boolean(event.data.ready) && base !== undefined;
      // The screens read their data again, now from the other source.
      (
        window as { madarQueries?: { invalidateQueries(): unknown } }
      ).madarQueries?.invalidateQueries();
    }
    return;
  }
  if (event.data?.type !== "madar:render") {
    return;
  }

  const nextStyle = document.createElement("style");
  nextStyle.textContent = event.data.css;
  document.head.append(nextStyle);
  style?.remove();
  style = nextStyle;
  // A saved version carries its styles inside its script (template 0.5.0): they go with it.
  for (const saved of document.querySelectorAll("style[data-madar]")) {
    saved.remove();
  }
  const nextScript = document.createElement("script");
  nextScript.textContent = event.data.js;
  script?.remove();
  document.body.append(nextScript);
  script = nextScript;
  tell("madar:rendered");
});

tell("madar:ready");
