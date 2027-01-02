import type { Place, Point } from "../game/night";

/** Where something is in the garden, if its place is measured from what it's in. */
export function outside(inner: Point, parent: Place): Point {
  return inner;
}
