import type { Ending } from "./news";

/** Counts how the fights of the fox end. */
export class Diary {
  private won = 0;
  private lost = 0;

  write(ending: Ending): void {
    if (ending.winner === ending.enemy.name) {
      this.lost = this.lost + 1;
    } else {
      this.won = this.won + 1;
    }
  }

  /** Such as "Won 2, lost 1". */
  summary(): string {
    return `Won ${this.won}, lost ${this.lost}`;
  }
}
