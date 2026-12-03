import { describe, expect, test } from "bun:test";
import { elapsed, runState, when } from "./format";

const now = new Date("2026-12-03T12:00:00Z").getTime();

describe("when", () => {
  test("says just now under a minute", () => {
    expect(when("2026-12-03T11:59:30Z", now)).toBe("just now");
  });

  test("counts minutes, hours and days within a week", () => {
    expect(when("2026-12-03T11:55:00Z", now)).toContain("5");
    expect(when("2026-12-03T09:00:00Z", now)).toContain("3");
    expect(when("2026-12-01T12:00:00Z", now)).toContain("2");
  });

  test("gives a date after a week", () => {
    expect(when("2026-11-01T12:00:00Z", now)).toContain("2026");
  });
});

test("elapsed reads in minutes, then hours", () => {
  expect(elapsed("2026-12-03T11:57:00Z", now)).toBe("3 min");
  expect(elapsed("2026-12-03T10:30:00Z", now)).toBe("1 h 30 min");
});

test("pipeline results are plain words", () => {
  expect(runState("succeeded")).toBe("Ready");
  expect(runState("inProgress")).toBe("Running");
  expect(runState("somethingNew")).toBe("somethingNew");
});
