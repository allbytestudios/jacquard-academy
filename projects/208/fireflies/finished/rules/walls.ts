import type { Box, Circle, Point } from "../game/night";
import { touchesBox } from "./touching";

/** Where someone is after a step, if the hedges let them. */
export function walk(who: Circle, step: Point, hedges: readonly Box[]): Point {
  const both = { x: who.x + step.x, y: who.y + step.y };
  const across = { x: both.x, y: who.y };
  const down = { x: who.x, y: both.y };
  for (const place of [both, across, down]) {
    if (!hedges.some((hedge) => touchesBox({ ...place, r: who.r }, hedge))) return place;
  }
  return { x: who.x, y: who.y };
}

/** Whether no hedge is between the two. */
export function canSee(from: Point, to: Point, hedges: readonly Box[]): boolean {
  for (let part = 0; part <= 50; part++) {
    const x = from.x + ((to.x - from.x) * part) / 50;
    const y = from.y + ((to.y - from.y) * part) / 50;
    if (hedges.some((hedge) => touchesBox({ x, y, r: 1 }, hedge))) return false;
  }
  return true;
}
