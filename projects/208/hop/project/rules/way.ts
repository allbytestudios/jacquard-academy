import { gapAfter, pieceAt, type Thing, type Way } from "../game/way";

/** The way with new things in front of the hare, which is at this place. */
export function grow(way: Way, at: number, speed: number, chance: () => number): Way {
  return way;
}

/** Only the things that the hare hasn't left far behind. */
export function withoutPassed(things: readonly Thing[], at: number): readonly Thing[] {
  return things;
}
