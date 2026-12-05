import type { Bundle } from "./bundler";

/*
 * The last working preview of each project, kept on this device, so opening a project shows its app
 * at once, before anything is fetched or bundled. Only what this person's own studio bundled is kept,
 * in the browser's storage for Madar's origin.
 */

const DATABASE = "madar-preview";
const STORE = "bundles";

function open(): Promise<IDBDatabase | undefined> {
  if (typeof indexedDB === "undefined") {
    return Promise.resolve(undefined);
  }
  return new Promise((resolve) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(undefined);
  });
}

/** The last bundle kept for a project, or undefined. Never fails: a missing cache only means waiting. */
export async function cachedBundle(projectId: string): Promise<Bundle | undefined> {
  const database = await open();
  if (!database) {
    return undefined;
  }
  return new Promise((resolve) => {
    const request = database.transaction(STORE, "readonly").objectStore(STORE).get(projectId);
    request.onsuccess = () => {
      const value = request.result as Partial<Bundle> | undefined;
      resolve(typeof value?.js === "string" ? { js: value.js, css: value.css ?? "" } : undefined);
    };
    request.onerror = () => resolve(undefined);
  });
}

/** Keeps a working bundle for next time. */
export async function keepBundle(projectId: string, bundle: Bundle): Promise<void> {
  const database = await open();
  if (!database) {
    return;
  }
  await new Promise<void>((resolve) => {
    const transaction = database.transaction(STORE, "readwrite");
    transaction.objectStore(STORE).put({ js: bundle.js, css: bundle.css }, projectId);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => resolve();
  });
}
