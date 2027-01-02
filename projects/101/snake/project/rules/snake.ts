import { contains, isSame, nextTo, type Direction, type Square } from "./squares";

/** A snake on a floor of squares. The first square is its head, and the last one is its tail. */
export class Snake {
  private squares: readonly Square[];
  private direction: Direction;
  /** How many squares it still grows. */
  private toGrow = 0;

  constructor(squares: readonly Square[], direction: Direction) {
    this.squares = squares;
    this.direction = direction;
  }

  getSquares(): readonly Square[] {
    return this.squares;
  }

  getHead(): Square {
    return this.squares[0];
  }

  /** Changes where it goes next. It can't turn back into its own neck. */
  turn(direction: Direction): void {
  }

  /** From now on, it's 1 square longer. It grows with its next move. */
  eat(): void {
  }

  /** Goes 1 square ahead: there's a new head, and the tail moves on. */
  move(): void {
  }

  /** Whether its head is on another part of it. */
  bitesItself(): boolean {
    return false;
  }
}
