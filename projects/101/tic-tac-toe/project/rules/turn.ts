import { isFree, isFull, placeMark, type Board, type Mark } from "./board";
import { winner } from "./winning";

export interface Turn {
  readonly board: Board;
  /** Who puts down the next mark. */
  readonly next: Mark;
}

export function otherMark(mark: Mark): Mark {
  return mark;
}

/** Whether somebody has won, or no square is free. */
export function isOver(board: Board): boolean {
  return false;
}

/** The turn after this one. If the game is over, or the square isn't free, it's the same turn. */
export function play(turn: Turn, square: number): Turn {
  return turn;
}
