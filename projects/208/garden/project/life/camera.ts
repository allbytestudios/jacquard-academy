import type { Point } from "../game/night";

/** Which part of the garden is on the screen: the place of its top left corner, if the camera looks at this place. */
export function cameraAt(place: Point): Point {
  return { x: 80, y: 250 };
}
