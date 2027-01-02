import type { Box, Circle, Point } from "../game/night";
import { direction } from "./directions";
import { nearestIn, touchesBox } from "./touching";

/** Where someone is after a step. A hedge pushes them out to its edge. */
export function move(who: Circle, step: Point, hedges: readonly Box[]): Point {
  let place = { x: who.x + step.x, y: who.y + step.y };
  for (const hedge of hedges) {
    if (!touchesBox({ ...place, r: who.r }, hedge)) continue;
    const edge = nearestIn(hedge, place);
    const out = direction(place.x - edge.x, place.y - edge.y);
    // The middle is in the hedge, so there's no way out to go.
    if (out.x === 0 && out.y === 0) return { x: who.x, y: who.y };
    place = { x: edge.x + out.x * who.r, y: edge.y + out.y * who.r };
  }
  return place;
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
