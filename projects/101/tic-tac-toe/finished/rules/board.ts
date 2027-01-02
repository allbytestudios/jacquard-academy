export type Mark = "X" | "O";
/** What is on a square: a mark, or null if it's free. */
export type Cell = Mark | null;

/**
 * The 9 squares, numbered like this:
 *
 *     0 1 2
 *     3 4 5
 *     6 7 8
 */
export type Board = readonly Cell[];

/** Whether nobody has put a mark on this square yet. */
export function isFree(board: Board, square: number): boolean {
  return board[square] === null;
}

/** A new board with the mark on this square. The old board stays as it is. */
export function placeMark(board: Board, square: number, mark: Mark): Board {
  const next = [...board];
  next[square] = mark;
  return next;
}

/** Whether no square is free anymore. */
export function isFull(board: Board): boolean {
  return !board.includes(null);
}
