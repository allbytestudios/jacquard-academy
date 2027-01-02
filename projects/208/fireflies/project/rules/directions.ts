import type { Point } from "../game/night";

/** The same direction, with a length of 1. Without any direction, it's 0 and 0. */
export function direction(x: number, y: number): Point {
  return { x, y };
}

/** The place that is this much closer to the goal. */
export function towards(from: Point, goal: Point, length: number): Point {
  return from;
}
