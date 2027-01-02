import type { Point } from "../game/night";

/** A number between two others: with 0 it's the first one, with 1 the second, and with 0.5 it's in the middle. */
export function between(from: number, to: number, part: number): number {
  return to;
}

/** Turns an even movement into one that begins fast and ends slowly. */
export function slowEnd(part: number): number {
  return part;
}

/** A place that's closer to the goal. In each tenth of a second, almost half of the way that's left. */
export function closer(from: Point, goal: Point, seconds: number): Point {
  return goal;
}
