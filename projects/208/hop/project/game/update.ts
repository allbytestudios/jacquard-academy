// One update of the game. Jumping, and what comes and goes, are in the folder rules.

import { fly, jumps, letGo } from "../rules/jump";
import { grow, withoutPassed } from "../rules/way";
import { jumpSpeed, longAgo, type Run } from "./run";
import type { Thing } from "./way";

/** Something that the player should see. */
export type News = "jump" | "land" | "carrot" | "gold" | "stumble" | "fall";

/** What the player does: whether the key went down since the last update, and whether it's down now. */
export interface Input {
  pressed: boolean;
  held: boolean;
}

const fastest = 430;

/** The ditch under the hare's feet, if there is one. */
function ditchAt(things: readonly Thing[], at: number): Thing | undefined {
  return things.find((thing) => thing.kind === "ditch" && at > thing.at + 6 && at < thing.at + thing.wide - 6);
}

export function update(before: Run, input: Input, seconds: number, chance: () => number): { run: Run; news: News[] } {
  const news: News[] = [];
  const run = { ...before, at: before.at + before.speed * seconds, speed: Math.min(fastest, before.speed + 0.8 * seconds), safe: Math.max(0, before.safe - seconds) };
  const way = grow(run.way, run.at, run.speed, chance);
  let things = withoutPassed(way.things, run.at);

  // The jump
  const ditch = ditchAt(things, run.at);
  const stands = run.hare.height === 0 && run.hare.rising === 0 && !ditch;
  let hare = { ...run.hare, offGround: stands ? 0 : run.hare.offGround + seconds, sincePress: input.pressed ? 0 : run.hare.sincePress + seconds };
  if (jumps(hare)) {
    hare = { height: Math.max(0, hare.height), rising: jumpSpeed, offGround: longAgo, sincePress: longAgo };
    news.push("jump");
  }
  if (!input.held) hare = letGo(hare);
  if (hare.height !== 0 || hare.rising !== 0 || ditch) {
    const was = hare.height;
    hare = fly(hare, seconds);
    if (hare.height <= 0 && was >= 0 && !ditch) {
      hare = { ...hare, height: 0, rising: 0 };
      if (was > 0) news.push("land");
    }
  }

  // It has fallen into a ditch, and climbs out on the other side.
  if (hare.height < -30) {
    hare = { ...hare, height: 60, rising: 0, offGround: longAgo };
    run.at = ditch ? ditch.at + ditch.wide + 12 : run.at + 30;
    run.hearts--;
    run.safe = 1.3;
    news.push("fall");
  }

  const reaches = ({ kind, at, wide, high }: Thing): boolean =>
    kind === "log" ? run.at + 11 > at && run.at - 11 < at + wide && hare.height < 26 : kind !== "ditch" && Math.abs(at - run.at) < 24 && high > hare.height - 14 && high < hare.height + 50;
  for (const thing of things.filter(reaches)) {
    if (thing.kind === "log") {
      if (run.safe > 0) continue;
      run.hearts--;
      run.safe = 1.3;
      news.push("stumble");
    } else {
      // Each carrot makes it faster.
      run.carrots += thing.kind === "gold" ? 3 : 1;
      run.speed = Math.min(fastest, run.speed + 5);
      things = things.filter((other) => other !== thing);
      news.push(thing.kind === "gold" ? "gold" : "carrot");
    }
  }
  return { run: { ...run, hare, way: { ...way, things } }, news };
}
