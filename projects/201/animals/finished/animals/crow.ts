// The crow flies diagonally, and turns at the edge. Rocks don't stop it.

import { isOnBoard, type Movement, type Square } from "../game/board";

export function flyDiagonally(right: 1 | -1, down: 1 | -1): Movement {
  return {
    state: `flies ${right},${down}`,
    goesNow: true,
    next([x, y], board) {
      const newRight = isOnBoard([x + right, y], board) ? right : right === 1 ? -1 : 1;
      const newDown = isOnBoard([x, y + down], board) ? down : down === 1 ? -1 : 1;
      const square: Square = [x + newRight, y + newDown];
      return { square, movement: flyDiagonally(newRight, newDown) };
    },
  };
}

export const crow = flyDiagonally(1, 1);
