import type { Cat } from "../game/night";

/** Whether a movement came to this moment since the last update. All times are in seconds, and it begins again after `length`. */
export function passed(before: number, now: number, moment: number, length: number): boolean {
  return Math.floor((now - moment) / length) > Math.floor((before - moment) / length);
}

/** How loud the crickets are, from 0 to 1. */
export function cricketsFor(mood: Cat["mood"]): number {
  if (mood === "hunts") return 0;
  return mood === "looks" ? 0.35 : 1;
}
