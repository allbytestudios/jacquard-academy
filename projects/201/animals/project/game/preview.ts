// What each choice would lead to. It tries them with the real animals, so it is always right.

import type { Board, Square } from "./board";
import { choicesOf, takeTurn } from "./turn";

export interface Preview {
  square: Square;
  /** The animal that would catch the fox here. */
  caughtBy?: string;
  /** Animals that would do something else from now on than they would if they hadn't noticed the fox. */
  wakes: string[];
}

export function previewsOf(board: Board): Preview[] {
  return choicesOf(board).map((square) => {
    const turn = takeTurn(board, square);
    const wakes = turn.board.animals.filter((animal, index) => board.animals[index]!.movement.state === "asleep" && animal.movement.state !== "asleep");
    return { square, caughtBy: turn.by, wakes: wakes.map((animal) => animal.name) };
  });
}
