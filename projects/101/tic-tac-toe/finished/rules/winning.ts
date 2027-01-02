import type { Board, Mark } from "./board";

/** All lines of 3 squares: the rows, the columns and the diagonals. */
export const lines: readonly (readonly number[])[] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

/** The line with 3 equal marks, or null if there is none. */
export function winningLine(board: Board): readonly number[] | null {
  for (const line of lines) {
    const mark = board[line[0]];
    if (mark !== null && board[line[1]] === mark && board[line[2]] === mark) {
      return line;
    }
  }
  return null;
}

/** Who has won, or null if nobody has. */
export function winner(board: Board): Mark | null {
  const line = winningLine(board);
  if (line === null) {
    return null;
  }
  return board[line[0]];
}
