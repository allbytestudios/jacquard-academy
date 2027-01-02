// One update of the game: everything that changes in a short time. Falling and running are in the folder rules.

import { fall } from "../rules/fall";
import { run } from "../rules/run";
import { field, most, type Falling, type Keys, type Round } from "./round";

/** Something that the player should see. */
export interface News {
  what: "caught" | "full" | "hit" | "missed";
  x: number;
}

/** `chance` gives a number from 0 up to 1, another one each time. */
export function update(before: Round, keys: Keys, seconds: number, chance: () => number): { round: Round; news: News[] } {
  const news: News[] = [];
  const clock = Math.max(0, before.clock - seconds), dizzy = Math.max(0, before.dizzy - seconds);
  const x = dizzy > 0 ? before.x : run(before.x, keys, before.carried, seconds);
  const round = { ...before, clock, dizzy, x: Math.min(field.right, Math.max(field.left, x)), nextIn: before.nextIn - seconds };
  const falling: Falling[] = [];

  for (const one of before.falling) {
    const now = fall(one, seconds);
    const atBasket = one.y < field.basket && now.y >= field.basket && Math.abs(now.x - round.x) <= (now.kind === "cone" ? 28 : 36);
    if (atBasket && round.dizzy === 0) {
      if (now.kind === "cone") {
        news.push({ what: "hit", x: round.x });
        round.carried = 0;
        round.dizzy = 0.9;
        continue;
      }
      if (round.carried < most) {
        news.push({ what: "caught", x: round.x });
        round.carried++;
        continue;
      }
      news.push({ what: "full", x: round.x });
    }
    if (now.y < field.ground) falling.push(now);
    else if (now.kind === "apple") news.push({ what: "missed", x: now.x });
  }

  if (round.nextIn <= 0 && falling.length < 14) falling.push(newOne(clock, chance));
  // The later it is, the sooner the next one comes.
  if (round.nextIn <= 0) round.nextIn = (0.55 + 0.005 * clock) * (0.7 + 0.6 * chance());
  return { round: { ...round, falling }, news };
}

/** Every fourth one is a pine cone. The later it is, the faster they fall. */
function newOne(clock: number, chance: () => number): Falling {
  return { kind: chance() < 0.24 ? "cone" : "apple", x: 30 + 250 * chance(), y: field.tree, speed: 315 - 1.75 * clock, shakes: 0.7 };
}
