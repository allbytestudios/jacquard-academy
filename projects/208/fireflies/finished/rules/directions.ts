import type { Point } from "../game/night";

/** The same direction, with a length of 1. Without any direction, it's 0 and 0. */
export function direction(x: number, y: number): Point {
  const length = Math.hypot(x, y);
  if (length === 0) return { x: 0, y: 0 };
  return { x: x / length, y: y / length };
}

/** The place that is this much closer to the goal. */
export function towards(from: Point, goal: Point, length: number): Point {
  if (Math.hypot(goal.x - from.x, goal.y - from.y) <= length) return goal;
  const way = direction(goal.x - from.x, goal.y - from.y);
  return { x: from.x + way.x * length, y: from.y + way.y * length };
}
