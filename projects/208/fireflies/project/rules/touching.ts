import type { Box, Circle, Point } from "../game/night";

/** Whether two circles touch. */
export function touch(a: Circle, b: Circle): boolean {
  return false;
}

/** The point of a box that's nearest to another point. */
export function nearestIn(box: Box, point: Point): Point {
  return point;
}

/** Whether a circle touches a box. */
export function touchesBox(circle: Circle, box: Box): boolean {
  return false;
}
