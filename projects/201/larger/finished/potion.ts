/** A potion that needs 10 seconds to fill up again after each use. */
export class Potion {
  private readyAt = 0;
  private clock: () => number;

  constructor(clock: () => number = Date.now) {
    this.clock = clock;
  }

  /** Drinks it, if it's full. Says whether that worked. */
  drink(): boolean {
    const now = this.clock();
    if (now < this.readyAt) {
      return false;
    }
    this.readyAt = now + 10000;
    return true;
  }
}
