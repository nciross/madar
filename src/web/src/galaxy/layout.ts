export type Point = { x: number; y: number };

const ARMS = 2;
const TURN = 1.6 * Math.PI;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const CORE = 0.3;

/** Angle of a dust arm at a distance from the core (0 to 1). */
export function armAngle(arm: number, distance: number, twist: number): number {
  return (arm * 2 * Math.PI) / ARMS + twist * TURN * distance;
}

/**
 * Places the star at an index in a square from -1 to 1. Turning by the golden angle
 * gives every star the most room. A star keeps its place until the galaxy outgrows its size.
 */
export function starPosition(index: number, total: number): Point {
  const capacity = Math.max(24, Math.ceil(total / 24) * 24);
  const share = (index + 0.5) / capacity;
  const distance = 0.96 * Math.sqrt(CORE ** 2 + (1 - CORE ** 2) * share);
  const angle = index * GOLDEN_ANGLE;
  return { x: distance * Math.cos(angle), y: distance * Math.sin(angle) };
}
