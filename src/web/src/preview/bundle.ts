import * as esbuild from "esbuild-wasm";
import wasmUrl from "esbuild-wasm/esbuild.wasm?url";
import { createBundler } from "./bundler";

export type { Bundle, SourceFile } from "./bundler";
export { explain } from "./bundler";

let ready: Promise<void> | undefined;

/** The browser's bundler: esbuild compiled to WebAssembly, loaded once, kept warm between bundles. */
export const { bundle } = createBundler(async () => {
  ready ??= esbuild.initialize({ wasmURL: wasmUrl, worker: false });
  await ready;
  return esbuild;
});
