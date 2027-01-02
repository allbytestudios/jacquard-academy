export type Direction = "up" | "down" | "left" | "right";

/** A place on the floor. Column 0 is on the left, and row 0 is at the top. */
export interface Square {
  readonly column: number;
  readonly row: number;
}

/** The square beside this one, in this direction. */
export function nextTo(square: Square, direction: Direction): Square {
  return square;
}

/** Whether both are the same place. */
export function isSame(a: Square, b: Square): boolean {
  return false;
}

/** Whether this place is one of the squares. */
export function contains(squares: readonly Square[], square: Square): boolean {
  return false;
}

/** All squares of a floor that aren't taken. */
export function freeSquares(columns: number, rows: number, taken: readonly Square[]): Square[] {
  return [];
}
