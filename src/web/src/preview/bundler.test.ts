import { afterAll, expect, test } from "bun:test";
import * as esbuild from "esbuild-wasm";
import { createBundler, explain } from "./bundler";
import { root } from "./resolve";

let ready: Promise<void> | undefined;
const bundler = createBundler(async () => {
  ready ??= esbuild.initialize({});
  await ready;
  return esbuild;
});
afterAll(() => bundler.dispose());

const app = (title: string) => ({
  path: `${root}app/App.tsx`,
  content: `export function App() { return <h1>${title}</h1>; }`,
});

test("a changed file shows in the next bundle", async () => {
  const first = await bundler.bundle([app("Rooms")]);
  const second = await bundler.bundle([app("Bookings")]);

  expect(first.js).toContain("Rooms");
  expect(second.js).toContain("Bookings");
  expect(second.js).not.toContain("Rooms");
});

test("a file added later can be imported", async () => {
  const page = {
    path: `${root}rooms/RoomsPage.tsx`,
    content: "export const RoomsPage = () => <p>Free rooms</p>;",
  };
  const withPage = {
    path: `${root}app/App.tsx`,
    content: `import { RoomsPage } from "../rooms/RoomsPage";\nexport function App() { return <RoomsPage />; }`,
  };

  await bundler.bundle([app("Rooms")]);
  const result = await bundler.bundle([withPage, page]);

  expect(result.js).toContain("Free rooms");
});

test("a broken file is explained with its place, and the next good one still bundles", async () => {
  const broken = { path: `${root}app/App.tsx`, content: "export function App() { return <h1>; }" };

  const problem = await bundler.bundle([broken]).then(
    () => "",
    (error) => explain(error),
  );
  const fixed = await bundler.bundle([app("Fixed")]);

  expect(problem).toContain("app/App.tsx, line 1");
  expect(fixed.js).toContain("Fixed");
});

test("bundles finish in the order they were asked for", async () => {
  const order: string[] = [];
  await Promise.all(
    ["One", "Two", "Three"].map((title) =>
      bundler.bundle([app(title)]).then((result) => {
        order.push(result.js.includes(title) ? title : "?");
      }),
    ),
  );

  expect(order).toEqual(["One", "Two", "Three"]);
});
