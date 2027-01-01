// The wolf chases the fox, but only every second turn.

import type { Movement } from "../game/board";
import { chase } from "./chase";

/** Waits in one turn, and moves in the next. It works with any movement. */
export function everySecondTurn(movement: Movement, ready = false): Movement {
  return {
    state: `${movement.state}, ${ready ? "ready" : "waits"}`,
    goesNow: ready && movement.goesNow,
    next(from, board) {
      if (!ready) return { square: from, movement: everySecondTurn(movement, true) };
      const step = movement.next(from, board);
      return { square: step.square, movement: everySecondTurn(step.movement) };
    },
  };
}

export const wolf = everySecondTurn(chase);

/** For an easier game. It moves every fourth turn. */
export const lazyWolf = everySecondTurn(wolf);
