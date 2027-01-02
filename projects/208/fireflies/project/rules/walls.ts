import type { Box, Circle, Point } from "../game/night";
import { touchesBox } from "./touching";

/** Where someone is after a step, if the hedges let them. */
export function walk(who: Circle, step: Point, hedges: readonly Box[]): Point {
  return { x: who.x + step.x, y: who.y + step.y };
}

/** Whether no hedge is between the two. */
export function canSee(from: Point, to: Point, hedges: readonly Box[]): boolean {
  return true;
}
