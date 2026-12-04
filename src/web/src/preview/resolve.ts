export const root = "src/web/src/";
export const entryPath = `${root}madar-preview-entry.tsx`;

const vendor = new Set([
  "react",
  "react-dom",
  "react-dom/client",
  "react/jsx-runtime",
  "@tanstack/react-query",
]);

/** Replaces what must not run in a preview: real sign-in. */
export const stubs: Record<string, string> = {
  [`${root}app/auth.ts`]: `
    export const createAuth = async () => ({});
    export const signIn = async () => {};
    export const signOut = async () => {};
    export const getAccessToken = async () => "preview";`,
  "@azure/msal-react": `
    export const MsalProvider = ({ children }) => children;
    export const AuthenticatedTemplate = ({ children }) => children;
    export const UnauthenticatedTemplate = () => null;
    const account = { name: "Preview user", username: "preview", idTokenClaims: { roles: [] } };
    export const useMsal = () => ({ instance: { getActiveAccount: () => account }, accounts: [account] });
    export const useIsAuthenticated = () => true;`,
  "@azure/msal-browser": `
    export class PublicClientApplication {}
    export class InteractionRequiredAuthError extends Error {}`,
};

export type Resolution = { kind: "source" | "stub" | "vendor"; path: string } | { error: string };

/** Finds what an import in the previewed app refers to. */
export function resolve(specifier: string, importer: string, paths: Set<string>): Resolution {
  if (!specifier.startsWith(".")) {
    if (vendor.has(specifier)) {
      return { kind: "vendor", path: specifier };
    }
    return specifier in stubs
      ? { kind: "stub", path: specifier }
      : { error: `"${specifier}" is not available in the preview.` };
  }

  const parts = importer.split("/").slice(0, -1);
  for (const part of specifier.split("/")) {
    if (part === "..") {
      parts.pop();
    } else if (part !== ".") {
      parts.push(part);
    }
  }

  const base = parts.join("/");
  const found = [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`].find(
    (candidate) => paths.has(candidate),
  );
  if (!found) {
    return { error: `${specifier} does not exist.` };
  }
  return { kind: found in stubs ? "stub" : "source", path: found };
}

/**
 * Starts the app the way its main.tsx does, without sign-in. A newer version of the app renders into the
 * same root and query cache, so the page and the temporary data the person was looking at stay.
 */
export function entrySource(paths: Iterable<string>): string {
  const styles = [...paths]
    .filter((path) => path.endsWith(".css"))
    .sort((a, b) => Number(b.endsWith("tokens.css")) - Number(a.endsWith("tokens.css")))
    .map((path) => `import "./${path.slice(root.length)}";`);
  return `${styles.join("\n")}
    import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
    import { createRoot } from "react-dom/client";
    import { App } from "./app/App";
    window.madarRoot ??= createRoot(document.getElementById("root"));
    window.madarQueries ??= new QueryClient();
    window.madarRoot.render(
      <QueryClientProvider client={window.madarQueries}><App /></QueryClientProvider>);`;
}
