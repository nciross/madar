type Item = Record<string, unknown> & { id: string };

const json = (value: unknown, status = 200) =>
  new Response(value === undefined ? null : JSON.stringify(value), {
    status,
    headers: { "Content-Type": "application/json" },
  });

/**
 * Answers the previewed app's API calls from memory: a list per path, with create, read, update and delete.
 * Nothing leaves the frame, and everything is forgotten when it reloads.
 */
export function createTemporaryApi() {
  const collections = new Map<string, Item[]>();

  return async (input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> => {
    const url = new URL(
      input instanceof Request ? input.url : String(input),
      "http://preview.invalid",
    );
    if (!url.pathname.startsWith("/api/")) {
      return json({ title: "The preview has no network." }, 404);
    }

    const method = (init.method ?? "GET").toUpperCase();
    const body = typeof init.body === "string" ? (JSON.parse(init.body) as object) : {};
    const path = url.pathname.replace(/\/$/, "");
    const parent = path.slice(0, path.lastIndexOf("/"));
    const id = decodeURIComponent(path.slice(path.lastIndexOf("/") + 1));
    const item = collections.get(parent)?.find((candidate) => candidate.id === id);

    if (item && method === "GET") {
      return json(item);
    }
    if (item && (method === "PUT" || method === "PATCH")) {
      return json(Object.assign(item, body));
    }
    if (item && method === "DELETE") {
      collections.set(
        parent,
        (collections.get(parent) ?? []).filter((candidate) => candidate !== item),
      );
      return json(undefined, 204);
    }
    if (method === "GET") {
      return json(collections.get(path) ?? []);
    }
    if (method === "POST") {
      const created = { createdAt: new Date().toISOString(), ...body, id: crypto.randomUUID() };
      collections.set(path, [created, ...(collections.get(path) ?? [])]);
      return json(created, 201);
    }
    return json(undefined, 204);
  };
}
