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
    if (!isSame(nextTo(this.getHead(), direction), this.squares[1])) {
      this.direction = direction;
    }
  }

  /** From now on, it's 1 square longer. It grows with its next move. */
  eat(): void {
    this.toGrow = this.toGrow + 1;
  }

  /** Goes 1 square ahead: there's a new head, and the tail moves on. */
  move(): void {
    const next = [nextTo(this.getHead(), this.direction), ...this.squares];
    if (this.toGrow > 0) {
      this.toGrow = this.toGrow - 1;
    } else {
      next.splice(next.length - 1, 1);
    }
    this.squares = next;
  }

  /** Whether its head is on another part of it. */
  bitesItself(): boolean {
    return contains(this.squares.slice(1), this.getHead());
  }
}
