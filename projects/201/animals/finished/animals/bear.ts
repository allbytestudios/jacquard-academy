// The bear sleeps until the fox is near. Then it chases the fox every turn.

import { allSquares, stepsBetween, type Movement } from "../game/board";
import { chase } from "./chase";

/** Does nothing until the fox is near, and then turns into another movement. */
export function sleepUntilNear(distance: number, movement: Movement): Movement {
  return {
    state: "asleep",
    goesNow: false,
    next(from, board) {
      const isNear = stepsBetween(from, board.fox) <= distance;
      return { square: from, movement: isNear ? movement : this };
    },
    area: (from, board) => allSquares(board).filter((square) => stepsBetween(from, square) <= distance),
  };
}

export const bear = sleepUntilNear(2, chase);
