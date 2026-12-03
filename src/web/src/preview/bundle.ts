import * as esbuild from "esbuild-wasm";
import wasmUrl from "esbuild-wasm/esbuild.wasm?url";
import { entryPath, entrySource, resolve, stubs } from "./resolve";

export type SourceFile = { path: string; content: string };
export type Bundle = { js: string; css: string };

let ready: Promise<void> | undefined;

/** Bundles the app's web sources in the browser. It compiles them and runs none of them. */
export async function bundle(files: SourceFile[]): Promise<Bundle> {
  ready ??= esbuild.initialize({ wasmURL: wasmUrl, worker: false });
  await ready;

  const sources = new Map(files.map((file) => [file.path, file.content]));
  const paths = new Set(sources.keys());
  sources.set(entryPath, entrySource(paths));

  const result = await esbuild.build({
    entryPoints: [entryPath],
    bundle: true,
    write: false,
    outdir: "out",
    format: "iife",
    target: "es2022",
    jsx: "automatic",
    logLevel: "silent",
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: [
      {
        name: "madar",
        setup(build) {
          build.onResolve({ filter: /.*/ }, (args) => {
            if (args.kind === "entry-point") {
              return { path: args.path, namespace: "source" };
            }
            const found = resolve(args.path, args.importer, paths);
            return "error" in found
              ? { errors: [{ text: found.error }] }
              : { path: found.path, namespace: found.kind };
          });
          build.onLoad({ filter: /.*/, namespace: "source" }, ({ path }) => ({
            contents: sources.get(path) ?? "",
            loader: path.endsWith(".css") ? "css" : path.endsWith(".ts") ? "ts" : "tsx",
          }));
          build.onLoad({ filter: /.*/, namespace: "stub" }, ({ path }) => ({
            contents: stubs[path] ?? "",
            loader: "js",
          }));
          build.onLoad({ filter: /.*/, namespace: "vendor" }, ({ path }) => ({
            contents: `module.exports = window.madarVendor[${JSON.stringify(path)}];`,
            loader: "js",
          }));
        },
      },
    ],
  });

  const output = (extension: string) =>
    result.outputFiles.find((file) => file.path.endsWith(extension))?.text ?? "";
  return { js: output(".js"), css: output(".css") };
}

/** A build problem in words: where, and what. */
export function explain(error: unknown): string {
  const failures = (error as esbuild.BuildFailure).errors;
  const first = failures?.[0];
  if (!first) {
    return error instanceof Error ? error.message : "The preview could not be built.";
  }
  const where = first.location
    ? `${first.location.file.replace("source:", "")}, line ${first.location.line}: `
    : "";
  return `${where}${first.text}`;
}
