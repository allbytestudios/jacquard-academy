// Follows one animal on an empty board, and writes down where it goes. The tests use it.

import type { Board, Movement, Square } from "./board";

export interface Walk {
  from: Square;
  /** Where the fox is. With several squares, it's on the next one in each turn. */
  fox: Square | readonly Square[];
  turns: number;
  rocks?: readonly Square[];
}

/** The square after each turn, such as "5,5 4,5 4,5". */
export function follow(movement: Movement, { from, fox, turns, rocks = [] }: Walk): string {
  const foxes = (typeof fox[0] === "number" ? [fox] : fox) as readonly Square[];
  const squares: Square[] = [];
  let [square, now] = [from, movement];
  for (let turn = 0; turn < turns; turn++) {
    const board: Board = { size: 6, fox: foxes[Math.min(turn, foxes.length - 1)]!, home: [5, 0], rocks, animals: [] };
    ({ square, movement: now } = now.next(square, board));
    squares.push(square);
  }
  return squares.map((one) => one.join()).join(" ");
}
