// One update of the game. What's in the folder rules decides where things are, where they go, and what they touch.

import { direction, towards } from "../rules/directions";
import { newFirefly } from "../rules/firefly";
import { outside } from "../rules/places";
import { touch } from "../rules/touching";
import { canSee, walk } from "../rules/walls";
import { garden, hedges, lanternInMouse, type Cat, type Firefly, type Night, type Point } from "./night";

/** Something that the player should see. */
export type News = "caught a firefly" | "seen" | "caught by the cat";

/** Where the player wants to go, each from -1 to 1, and whether the lantern is on. */
export interface Input extends Point {
  light: boolean;
}

const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const inGarden = <Kind extends Point>(one: Kind): Kind => ({ ...one, x: Math.min(garden.right, Math.max(garden.left, one.x)), y: Math.min(garden.bottom, Math.max(garden.top, one.y)) });
const anywhere = (chance: () => number): Point => ({ x: garden.left + 20 + chance() * 400, y: garden.top + 20 + chance() * 440 });

export function newNight(chance: () => number): Night {
  return {
    mouse: { x: 340, y: 500, flipped: false },
    cat: { x: 400, y: 90, mood: "strolls", goal: { x: 240, y: 200 }, wait: 2 },
    fireflies: Array.from({ length: 9 }, () => newFirefly(chance)),
    jar: 0,
    clock: 75,
    nextIn: 1,
    safe: 0,
  };
}

export function update(before: Night, input: Input, seconds: number, chance: () => number): { night: Night; news: News[] } {
  const news: News[] = [];
  const night = { ...before, clock: Math.max(0, before.clock - seconds), nextIn: before.nextIn - seconds, safe: Math.max(0, before.safe - seconds) };

  // The mouse is slower while it holds up the light.
  const way = direction(input.x, input.y), length = (input.light ? 110 : 150) * seconds;
  const place = walk({ ...before.mouse, r: 11 }, { x: way.x * length, y: way.y * length }, hedges);
  const mouse = inGarden({ ...place, flipped: way.x === 0 ? before.mouse.flipped : way.x < 0 });
  const lantern = outside(lanternInMouse, mouse);
  night.mouse = mouse;

  // The cat
  const cat = think(before.cat, night, input.light, seconds, chance);
  if (cat.mood === "hunts" && before.cat.mood !== "hunts") news.push("seen");
  const pace = { strolls: 55, looks: 105, hunts: 142 }[cat.mood], next = towards(cat, cat.goal, pace * seconds);
  night.cat = { ...cat, ...inGarden(walk({ ...cat, r: 13 }, { x: next.x - cat.x, y: next.y - cat.y }, hedges)) };
  if (night.safe === 0 && touch({ ...night.cat, r: 13 }, { ...mouse, r: 11 })) {
    night.jar = Math.floor(night.jar / 2);
    night.safe = 1.6;
    night.cat = { ...night.cat, mood: "strolls", goal: { x: 480 - mouse.x, y: 600 - mouse.y }, wait: 4 };
    news.push("caught by the cat");
  }

  // The fireflies
  const fireflies: Firefly[] = [];
  for (const one of before.fireflies) {
    if (touch({ ...one, r: 6 }, { ...mouse, r: 18 })) {
      night.jar++;
      news.push("caught a firefly");
    } else fireflies.push(fly(one, mouse, input.light ? lantern : undefined, seconds, chance));
  }
  if (night.nextIn <= 0) {
    night.nextIn = 0.9;
    if (fireflies.length < 14) fireflies.push(newFirefly(chance));
  }
  night.fireflies = fireflies;
  return { night, news };
}

/** What the cat wants now. */
function think(cat: Cat, { mouse, safe }: Night, light: boolean, seconds: number, chance: () => number): Cat {
  const wait = cat.wait - seconds, far = distance(cat, mouse), goal = { x: mouse.x, y: mouse.y };
  if (safe === 0 && (far < 60 || (light && far < 330)) && canSee(cat, mouse, hedges)) return { ...cat, mood: "hunts", goal, wait: 1.2 };
  // It can't see the mouse, but there's a light over there.
  if (safe === 0 && light && cat.mood === "strolls") return { ...cat, mood: "looks", goal, wait: 4 };
  if (wait <= 0 || distance(cat, cat.goal) < 14) return { ...cat, mood: "strolls", goal: anywhere(chance), wait: 4 };
  return { ...cat, wait };
}

/** In the light, it comes closer. In the dark, it darts away from the mouse. Otherwise it flies around. */
function fly(one: Firefly, mouse: Point, light: Point | undefined, seconds: number, chance: () => number): Firefly {
  if (light && distance(one, light) < 170) return { ...one, ...towards(one, light, 95 * seconds) };
  if (!light && distance(one, mouse) < 75) return inGarden({ ...one, ...towards(one, { x: 2 * one.x - mouse.x, y: 2 * one.y - mouse.y }, 140 * seconds) });
  const way = one.way + (chance() - 0.5) * 340 * seconds, angle = (way * Math.PI) / 180;
  const next = towards(one, { x: one.x + 100 * Math.cos(angle), y: one.y + 100 * Math.sin(angle) }, 34 * seconds), inside = inGarden(next);
  // At the edge, it turns.
  return { ...one, ...inside, way: inside.x === next.x && inside.y === next.y ? way : way + 120 };
}
