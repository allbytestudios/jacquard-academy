// How the innkeeper chooses a square. Your functions do most of the work.

import { isFree, placeMark, type Board, type Mark } from "../rules/board";
import { otherMark } from "../rules/turn";
import { winner } from "../rules/winning";

const all = [0, 1, 2, 3, 4, 5, 6, 7, 8];

/**
 * First a square that wins. Then one where the other player would win. Then the middle, a corner, or what's left.
 * To find out, the innkeeper puts a mark on a new board, and looks at who has won there. Now and then, the innkeeper is tired and doesn't look.
 */
export function choose(board: Board, mark: Mark, chance: () => number): number | undefined {
  const free = all.filter((square) => isFree(board, square)), anyOf = (squares: number[]) => squares[Math.floor(chance() * squares.length)];
  const wins = (who: Mark) => free.filter((square) => winner(placeMark(board, square, who)) === who);
  const mine = wins(mark), theirs = wins(otherMark(mark));
  if (mine.length > 0) return anyOf(mine);
  if (theirs.length > 0 && chance() < 0.7) return anyOf(theirs);
  const good = free.filter((square) => square === 4 || (!free.includes(4) && square % 2 === 0));
  return good.length > 0 && chance() < 0.6 ? anyOf(good) : anyOf(free);
}
