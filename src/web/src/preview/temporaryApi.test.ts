import { expect, test } from "bun:test";
import { createTemporaryApi } from "./temporaryApi";

const send = (method: string, body: object) => ({ method, body: JSON.stringify(body) });

test("keeps what the previewed app creates", async () => {
  const api = createTemporaryApi();
  expect(await (await api("/api/notes")).json()).toEqual([]);

  const created = await (await api("/api/notes", send("POST", { text: "Hi" }))).json();
  expect(created).toMatchObject({ text: "Hi" });

  await api(`/api/notes/${created.id}`, send("PUT", { text: "Changed" }));
  expect((await (await api("/api/notes")).json())[0].text).toBe("Changed");

  expect((await api(`/api/notes/${created.id}`, { method: "DELETE" })).status).toBe(204);
  expect(await (await api("/api/notes")).json()).toEqual([]);
});

test("reaches nothing outside the app", async () => {
  expect((await createTemporaryApi()("https://example.com/steal")).status).toBe(404);
});
