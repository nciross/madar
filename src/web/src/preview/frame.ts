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

window.addEventListener("message", (event: MessageEvent<Bundle>) => {
  if (event.source !== window.parent || event.data?.type !== "madar:render") {
    return;
  }

  const style = document.createElement("style");
  style.textContent = event.data.css;
  document.head.append(style);
  const script = document.createElement("script");
  script.textContent = event.data.js;
  document.body.append(script);
  tell("madar:rendered");
});

tell("madar:ready");
