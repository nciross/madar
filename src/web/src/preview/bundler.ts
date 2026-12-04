import type * as esbuild from "esbuild-wasm";
import { entryPath, entrySource, resolve, stubs } from "./resolve";

export type SourceFile = { path: string; content: string };
export type Bundle = { js: string; css: string };

type Esbuild = Pick<typeof esbuild, "context">;

/**
 * Bundles an app's web sources again and again as the AI changes them. One esbuild context stays alive
 * while the same files exist, so a change to a file's content only rebuilds; a file added or removed
 * starts a new context, since imports may resolve differently. It compiles the sources and runs none.
 */
export function createBundler(load: () => Promise<Esbuild>) {
  const sources = new Map<string, string>();
  let paths = new Set<string>();
  let context: esbuild.BuildContext | undefined;
  let queue: Promise<unknown> = Promise.resolve();

  async function start(api: Esbuild) {
    await context?.dispose();
    context = await api.context({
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
  }

  async function run(files: SourceFile[]): Promise<Bundle> {
    const api = await load();
    const next = new Set(files.map((file) => file.path));
    const sameFiles =
      context && next.size === paths.size && [...next].every((path) => paths.has(path));
    sources.clear();
    for (const file of files) {
      sources.set(file.path, file.content);
    }
    paths = next;
    sources.set(entryPath, entrySource(paths));
    if (!sameFiles) {
      await start(api);
    }
    const result = await (context as esbuild.BuildContext).rebuild();
    const output = (extension: string) =>
      result.outputFiles?.find((file) => file.path.endsWith(extension))?.text ?? "";
    return { js: output(".js"), css: output(".css") };
  }

  return {
    /** One bundle at a time, in the order asked: a slow bundle never overwrites a newer one. */
    bundle(files: SourceFile[]): Promise<Bundle> {
      const next = queue.then(() => run(files));
      queue = next.catch(() => undefined);
      return next;
    },
    async dispose() {
      await queue;
      await context?.dispose();
      context = undefined;
    },
  };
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
