import type { Box, Circle } from "../game/night";

/** Whether two circles touch. */
export function touch(a: Circle, b: Circle): boolean {
  return false;
}

/** Whether a circle touches a box. */
export function touchesBox(circle: Circle, box: Box): boolean {
  return false;
}
