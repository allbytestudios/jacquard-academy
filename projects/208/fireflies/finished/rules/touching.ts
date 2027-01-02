import type { Box, Circle } from "../game/night";

/** Whether two circles touch. */
export function touch(a: Circle, b: Circle): boolean {
  return Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r;
}

/** Whether a circle touches a box. */
export function touchesBox(circle: Circle, box: Box): boolean {
  const x = Math.min(box.x + box.w, Math.max(box.x, circle.x));
  const y = Math.min(box.y + box.h, Math.max(box.y, circle.y));
  return Math.hypot(circle.x - x, circle.y - y) < circle.r;
}
