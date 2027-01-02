import { screen, size, type Point } from "../game/night";

/** Which part of the garden is on the screen: the place of its top left corner, if the camera looks at this place. */
export function cameraAt(place: Point): Point {
  const x = place.x - screen.w / 2;
  const y = place.y - screen.h / 2;
  return {
    x: Math.min(size.w - screen.w, Math.max(0, x)),
    y: Math.min(size.h - screen.h, Math.max(-screen.bar, y)),
  };
}
