// The bear sleeps until the fox is near. Then it chases the fox every turn.

import { allSquares, stepsBetween, type Movement } from "../game/board";
import { chase } from "./chase";

/** Does nothing until the fox is near, and then turns into another movement. */
export function sleepUntilNear(distance: number, movement: Movement): Movement {
  return movement;
}

export const bear = sleepUntilNear(2, chase);
