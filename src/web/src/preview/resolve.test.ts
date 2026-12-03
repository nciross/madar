import { expect, test } from "bun:test";
import { entrySource, resolve, root } from "./resolve";

const paths = new Set([`${root}app/App.tsx`, `${root}app/auth.ts`, `${root}notes/NotesPage.tsx`]);

test("finds files relative to the importer", () => {
  expect(resolve("../notes/NotesPage", `${root}app/App.tsx`, paths)).toEqual({
    kind: "source",
    path: `${root}notes/NotesPage.tsx`,
  });
});

test("replaces sign-in", () => {
  expect(resolve("./auth", `${root}app/App.tsx`, paths)).toMatchObject({ kind: "stub" });
  expect(resolve("@azure/msal-react", `${root}app/App.tsx`, paths)).toMatchObject({ kind: "stub" });
});

test("refuses other packages and missing files", () => {
  expect(resolve("left-pad", `${root}app/App.tsx`, paths)).toHaveProperty("error");
  expect(resolve("./Missing", `${root}app/App.tsx`, paths)).toHaveProperty("error");
});

test("loads the design tokens before other styles", () => {
  const source = entrySource([`${root}styles/app.css`, `${root}styles/tokens.css`]);
  expect(source.indexOf("tokens.css")).toBeLessThan(source.indexOf("app.css"));
});
