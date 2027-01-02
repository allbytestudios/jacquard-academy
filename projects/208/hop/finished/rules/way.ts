import { gapAfter, pieceAt, type Thing, type Way } from "../game/way";

/** The way with new things in front of the hare, which is at this place. */
export function grow(way: Way, at: number, speed: number, chance: () => number): Way {
  const things = [...way.things];
  let nextAt = way.nextAt;
  while (nextAt < at + 700) {
    things.push(...pieceAt(nextAt, speed, chance));
    nextAt = nextAt + gapAfter(speed, chance);
  }
  return { things, nextAt };
}

/** Only the things that the hare hasn't left far behind. */
export function withoutPassed(things: readonly Thing[], at: number): readonly Thing[] {
  return things.filter((thing) => thing.at + thing.wide > at - 200);
}
