import { expect, test } from "bun:test";
import { starPosition } from "./layout";

test.each([1, 24, 25, 200])("keeps %d stars inside the sky and apart", (total) => {
  const stars = Array.from({ length: total }, (_, index) => starPosition(index, total));

  for (const star of stars) {
    expect(Math.hypot(star.x, star.y)).toBeLessThan(1);
  }
  expect(new Set(stars.map((star) => `${star.x},${star.y}`)).size).toBe(total);
});

test("a new star does not move the others", () => {
  expect(starPosition(3, 4)).toEqual(starPosition(3, 24));
});
