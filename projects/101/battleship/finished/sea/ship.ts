/** One ship. It knows its squares and its hits, and nobody else can look at them. */
export class Ship {
  readonly name: string;
  private readonly squares: readonly string[];
  private hits: string[] = [];

  /** `squares` has the names of the squares that the ship is on, such as "C4" and "C5". */
  constructor(name: string, squares: readonly string[]) {
    this.name = name;
    this.squares = squares;
  }

  /** Whether the ship is on this square. */
  isOn(square: string): boolean {
    return this.squares.includes(square);
  }

  /** Remembers a hit. Nothing happens if the ship isn't on this square, or was hit there before. */
  hit(square: string): void {
    if (this.isOn(square) && !this.hits.includes(square)) {
      this.hits.push(square);
    }
  }

  /** Whether each of its squares was hit. */
  isSunk(): boolean {
    return this.hits.length === this.squares.length;
  }
}
