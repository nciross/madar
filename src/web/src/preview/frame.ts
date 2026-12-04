// Runs inside the preview's sandboxed frame. Bundled on its own, as a classic script.
import * as query from "@tanstack/react-query";
import * as react from "react";
import * as jsx from "react/jsx-runtime";
import * as reactDom from "react-dom";
import * as client from "react-dom/client";
import { createTemporaryApi } from "./temporaryApi";

type Bundle = { type: "madar:render"; js: string; css: string };

const tell = (type: string, message = "") => window.parent.postMessage({ type, message }, "*");

Object.assign(window, {
  madarVendor: {
    react,
    "react-dom": reactDom,
    "react-dom/client": client,
    "react/jsx-runtime": jsx,
    "@tanstack/react-query": query,
  },
  fetch: createTemporaryApi(),
});

window.addEventListener("error", (event) => tell("madar:error", event.message));
window.addEventListener("unhandledrejection", (event) =>
  tell("madar:error", String(event.reason instanceof Error ? event.reason.message : event.reason)),
);

// Each version replaces the previous one's styles and script; the app renders again into the same root.
let style: HTMLStyleElement | undefined;
let script: HTMLScriptElement | undefined;

window.addEventListener("message", (event: MessageEvent<Bundle>) => {
  if (event.source !== window.parent || event.data?.type !== "madar:render") {
    return;
  }

  const nextStyle = document.createElement("style");
  nextStyle.textContent = event.data.css;
  document.head.append(nextStyle);
  style?.remove();
  style = nextStyle;
  const nextScript = document.createElement("script");
  nextScript.textContent = event.data.js;
  script?.remove();
  document.body.append(nextScript);
  script = nextScript;
  tell("madar:rendered");
});

tell("madar:ready");
