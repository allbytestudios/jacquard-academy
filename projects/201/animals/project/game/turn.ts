// One turn of the game. It doesn't know any animal by name, so new ones fit in.

import { isOnBoard, isRock, sameSquare, type Board, type Square } from "./board";

export type Result = "playing" | "home" | "caught";

export interface Turn {
  board: Board;
  result: Result;
  /** The name of the animal that caught the fox. */
  by?: string;
}

/** The squares that the fox can choose. Its own is one of them: that means waiting. */
export function choicesOf(board: Board): Square[] {
  const [x, y] = board.fox;
  const near: Square[] = [[x, y], [x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
  return near.filter((square) => isOnBoard(square, board) && !isRock(square, board));
}

/** The fox goes to a square, then every animal moves in its own way. */
export function takeTurn(before: Board, fox: Square): Turn {
  const board = { ...before, fox };
  const met = board.animals.find((animal) => sameSquare(animal.square, fox));
  if (met) return { board, result: "caught", by: met.name };
  if (sameSquare(fox, board.home)) return { board, result: "home" };

  const animals = board.animals.map((animal) => ({ ...animal, ...animal.movement.next(animal.square, board) }));
  const catcher = animals.find((animal) => sameSquare(animal.square, fox));
  return { board: { ...board, animals }, result: catcher ? "caught" : "playing", by: catcher?.name };
}
