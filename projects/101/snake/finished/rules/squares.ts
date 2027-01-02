export type Direction = "up" | "down" | "left" | "right";

/** A place on the floor. Column 0 is on the left, and row 0 is at the top. */
export interface Square {
  readonly column: number;
  readonly row: number;
}

/** The square beside this one, in this direction. */
export function nextTo(square: Square, direction: Direction): Square {
  if (direction === "up") {
    return { column: square.column, row: square.row - 1 };
  }
  if (direction === "down") {
    return { column: square.column, row: square.row + 1 };
  }
  if (direction === "left") {
    return { column: square.column - 1, row: square.row };
  }
  return { column: square.column + 1, row: square.row };
}

/** Whether both are the same place. */
export function isSame(a: Square, b: Square): boolean {
  return a.column === b.column && a.row === b.row;
}

/** Whether this place is one of the squares. */
export function contains(squares: readonly Square[], square: Square): boolean {
  for (const one of squares) {
    if (isSame(one, square)) {
      return true;
    }
  }
  return false;
}

/** All squares of a floor that aren't taken. */
export function freeSquares(columns: number, rows: number, taken: readonly Square[]): Square[] {
  const free: Square[] = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const square = { column: column, row: row };
      if (!contains(taken, square)) {
        free.push(square);
      }
    }
  }
  return free;
}
