// The squares of the sea, and where the ships lie.

import type { Square } from "@lasse-engine/world";

export const size = 8;
export const kinds = [{ name: "battleship", length: 4 }, { name: "cruiser", length: 3 }, { name: "submarine", length: 3 }, { name: "destroyer", length: 2 }] as const;

export interface Place {
  name: (typeof kinds)[number]["name"];
  length: number;
  /** The first square, at the left or at the top. */
  from: Square;
  across: boolean;
}

/** [2, 3] is "C4": the letter is the column, and the number is the row. */
export const nameOf = ([column, row]: Square): string => "ABCDEFGH"[column]! + (row + 1);
export const allSquares: readonly Square[] = Array.from({ length: size * size }, (_, index) => [index % size, Math.floor(index / size)]);
export const squaresOf = ({ from: [column, row], across, length }: Place): Square[] => Array.from({ length }, (_, index) => (across ? [column + index, row] : [column, row + index]));

/** A place for each ship, by chance. Ships don't touch each other, not even at a corner. */
export function placeShips(chance: () => number): Place[] {
  const places: Place[] = [];
  while (places.length < kinds.length) {
    const kind = kinds[places.length]!, across = chance() < 0.5, along = Math.floor(chance() * (size - kind.length + 1)), other = Math.floor(chance() * size);
    const place: Place = { ...kind, across, from: across ? [along, other] : [other, along] };
    const near = (a: Square, b: Square) => Math.abs(a[0] - b[0]) < 2 && Math.abs(a[1] - b[1]) < 2;
    if (!places.some((one) => squaresOf(one).some((a) => squaresOf(place).some((b) => near(a, b))))) places.push(place);
  }
  return places;
}
