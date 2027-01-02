// How the enemy chooses a square. It knows only the answers to its own shots, like you.

import type { Square } from "@lasse-engine/world";
import type { Answer } from "../sea/fleet";
import { allSquares, nameOf, size } from "./places";

export class Enemy {
  private readonly tried = new Set<string>();
  /** The hits on a ship that isn't sunk yet. */
  private trail: Square[] = [];

  constructor(private readonly chance: () => number) {}

  choose(): Square {
    const open = allSquares.filter((square) => !this.tried.has(nameOf(square)));
    const near = this.aroundTrail().filter((square) => open.some((one) => nameOf(one) === nameOf(square)));
    const from = near.length > 0 ? near : open.length > 0 ? open : allSquares;
    return from[Math.floor(this.chance() * from.length)]!;
  }

  hear(square: Square, answer: Answer): void {
    this.tried.add(nameOf(square));
    if (answer === "hit") this.trail.push(square);
    if (answer !== "sunk") return;
    // Ships never touch each other, so around a sunk ship there is only water.
    for (const [x, y] of [...this.trail, square]) for (const [a, b] of allSquares) if (Math.abs(a - x) < 2 && Math.abs(b - y) < 2) this.tried.add(nameOf([a, b]));
    this.trail = [];
  }

  /** After 1 hit: the 4 squares next to it. After more: both ends of the line. */
  private aroundTrail(): Square[] {
    const [first, second] = this.trail;
    if (!first) return [];
    const columns = this.trail.map(([x]) => x), rows = this.trail.map(([, y]) => y), [x, y] = first;
    const across: Square[] = [[Math.min(...columns) - 1, y], [Math.max(...columns) + 1, y]], down: Square[] = [[x, Math.min(...rows) - 1], [x, Math.max(...rows) + 1]];
    const ends = !second ? [...across, ...down] : second[1] === y ? across : down;
    return ends.filter(([a, b]) => a >= 0 && b >= 0 && a < size && b < size);
  }
}
