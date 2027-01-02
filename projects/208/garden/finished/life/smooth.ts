import type { Point } from "../game/night";

/** A number between two others: with 0 it's the first one, with 1 the second, and with 0.5 it's in the middle. */
export function between(from: number, to: number, part: number): number {
  return from + (to - from) * part;
}

/** Turns an even movement into one that begins fast and ends slowly. */
export function slowEnd(part: number): number {
  return 1 - (1 - part) * (1 - part);
}

/** A place that's closer to the goal. In each tenth of a second, almost half of the way that's left. */
export function closer(from: Point, goal: Point, seconds: number): Point {
  const part = 1 - Math.exp(-6 * seconds);
  return { x: between(from.x, goal.x, part), y: between(from.y, goal.y, part) };
}
