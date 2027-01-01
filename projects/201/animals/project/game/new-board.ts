// Makes boards by chance, and only gives out boards that can be won.

import { allSquares, sameSquare, stepsBetween, type Board, type Kind, type Square } from "./board";
import { choicesOf, takeTurn } from "./turn";

/** Gives a number from 0 up to 1, like Math.random. Tests use a stand-in. */
export type Chance = () => number;

const longest = 25;

/** The shortest safe way home, or undefined if there is none. */
export function wayHome(start: Board): Square[] | undefined {
  const nameOf = ({ fox, animals }: Board) => [fox, ...animals.map(({ square, movement }) => `${square} ${movement.state}`)].join("|");
  const seen = new Set([nameOf(start)]);
  let ways: { board: Board; way: Square[] }[] = [{ board: start, way: [] }];
  for (let steps = 0; steps < longest; steps++) {
    const longer: typeof ways = [];
    for (const { board, way } of ways) {
      for (const square of choicesOf(board)) {
        const turn = takeTurn(board, square);
        if (turn.result === "home") return [...way, square];
        if (turn.result === "caught" || seen.has(nameOf(turn.board))) continue;
        seen.add(nameOf(turn.board));
        longer.push({ board: turn.board, way: [...way, square] });
      }
    }
    ways = longer;
  }
  return undefined;
}

/** A board by chance. It may be impossible to win. */
export function anyBoard(kinds: readonly Kind[], chance: Chance = Math.random): Board {
  const size = 6;
  const empty: Board = { size, fox: [0, size - 1], home: [size - 1, 0], rocks: [], animals: [] };
  const free = allSquares(empty).filter((square) => stepsBetween(square, empty.fox) >= 3 && !sameSquare(square, empty.home));
  const take = () => free.splice(Math.floor(chance() * free.length), 1)[0]!;
  const animals = kinds.map(({ name, movement }) => ({ name, square: take(), movement }));
  return { ...empty, animals, rocks: Array.from({ length: 5 }, take) };
}

export function newBoard(kinds: readonly Kind[], chance: Chance = Math.random): Board {
  for (let tries = 0; tries < 200; tries++) {
    const board = anyBoard(kinds, chance);
    if (wayHome(board)) return board;
  }
  throw new Error("No board could be won in 200 tries. Maybe the animals are too strong.");
}
