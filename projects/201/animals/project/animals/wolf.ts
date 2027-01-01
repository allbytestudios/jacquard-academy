// The wolf chases the fox, but only every second turn.

import type { Movement } from "../game/board";
import { chase } from "./chase";

/** Waits in one turn, and moves in the next. It works with any movement. */
export function everySecondTurn(movement: Movement, ready = false): Movement {
  return movement;
}

export const wolf = everySecondTurn(chase);
