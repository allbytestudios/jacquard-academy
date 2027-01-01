// The owl flies to and fro along its row. Rocks don't stop it.

import { allSquares, isOnBoard, type Movement, type Square } from "../game/board";

export function flyAlongRow(direction: 1 | -1 = 1): Movement {
  return {
    state: direction === 1 ? "flies right" : "flies left",
    goesNow: true,
    next([x, y], board) {
      const ahead: Square = [x + direction, y];
      if (isOnBoard(ahead, board)) return { square: ahead, movement: this };
      return { square: [x - direction, y], movement: flyAlongRow(direction === 1 ? -1 : 1) };
    },
    area: ([, y], board) => allSquares(board).filter((square) => square[1] === y),
  };
}

export const owl = flyAlongRow();
