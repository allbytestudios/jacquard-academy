import type { Hare } from "../game/run";

/** The hare as it is after some time in the air. */
export function fly(hare: Hare, seconds: number): Hare {
  return hare;
}

/** Whether it jumps in this moment. */
export function jumps(hare: Hare): boolean {
  return false;
}

/** The hare when nobody holds the key anymore. */
export function letGo(hare: Hare): Hare {
  return hare;
}
