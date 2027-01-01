// The board and everything on it. A board never changes: each turn makes a new one.

/** A column and a row. [0, 0] is at the upper left. */
export type Square = readonly [x: number, y: number];

/** One way to move. Every animal has one, and the game needs to know nothing else about it. */
export interface Movement {
  /** What the animal is doing, such as "waits". Two movements that act differently need different words here. */
  readonly state: string;
  /** Whether the animal moves in this turn. */
  readonly goesNow: boolean;
  /** Where the animal goes from this square, and how it moves after that. The fox has already moved. */
  next(from: Square, board: Board): Step;
  /** Squares that the player should know about, such as the row of the owl. */
  area?(from: Square, board: Board): Square[];
}

export interface Step {
  square: Square;
  movement: Movement;
}

/** One kind of animal, before it has a place on the board. */
export interface Kind {
  name: string;
  movement: Movement;
  /** What the player reads, such as "flies along the blue row". */
  rule: string;
}

export interface Animal {
  name: string;
  square: Square;
  movement: Movement;
}

export interface Board {
  size: number;
  fox: Square;
  home: Square;
  /** What blocks the way. Some of them look like bushes or stumps. */
  rocks: readonly Square[];
  animals: readonly Animal[];
}

export const sameSquare = (a: Square, b: Square): boolean => a[0] === b[0] && a[1] === b[1];

/** How many steps it takes from one square to another, without rocks. */
export const stepsBetween = (a: Square, b: Square): number => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);

export const isOnBoard = ([x, y]: Square, { size }: Board): boolean => x >= 0 && y >= 0 && x < size && y < size;

export const isRock = (square: Square, board: Board): boolean => board.rocks.some((rock) => sameSquare(rock, square));

export function allSquares({ size }: Board): Square[] {
  return Array.from({ length: size * size }, (_, index) => [index % size, Math.floor(index / size)] as const);
}
