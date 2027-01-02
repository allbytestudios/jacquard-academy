import type { Box, Circle, Point } from "../game/night";

/** Whether two circles touch. */
export function touch(a: Circle, b: Circle): boolean {
  return Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r;
}

/** The point of a box that's nearest to another point. */
export function nearestIn(box: Box, point: Point): Point {
  return {
    x: Math.min(box.x + box.w, Math.max(box.x, point.x)),
    y: Math.min(box.y + box.h, Math.max(box.y, point.y)),
  };
}

/** Whether a circle touches a box. */
export function touchesBox(circle: Circle, box: Box): boolean {
  const edge = nearestIn(box, circle);
  return Math.hypot(circle.x - edge.x, circle.y - edge.y) < circle.r;
}
