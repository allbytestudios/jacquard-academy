// What a run is made of.

import { firstWay, type Way } from "./way";

export interface Hare {
  /** How high it is above the ground, in pixels. */
  height: number;
  /** How fast it goes up, in pixels per second. Below 0, it comes down. */
  rising: number;
  /** Seconds since it last stood on the ground. 0 means that it stands there now. */
  offGround: number;
  /** Seconds since the player last pressed the key. 0 means that it happened just now. */
  sincePress: number;
}

export interface Run {
  hare: Hare;
  /** How far it has run, and how fast, in pixels and pixels per second. */
  at: number;
  speed: number;
  carrots: number;
  hearts: number;
  /** Seconds in which nothing can hurt it, after it was hurt. */
  safe: number;
  way: Way;
}

/** How fast it goes up at the beginning of a jump. */
export const jumpSpeed = 600;

/** For `offGround` and `sincePress`: so long ago that it doesn't count anymore. */
export const longAgo = 9;

export function newRun(): Run {
  return { hare: { height: 0, rising: 0, offGround: 0, sincePress: longAgo }, at: 0, speed: 215, carrots: 0, hearts: 3, safe: 0, way: firstWay() };
}
