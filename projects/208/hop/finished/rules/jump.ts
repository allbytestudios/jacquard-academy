import type { Hare } from "../game/run";

/** The hare as it is after some time in the air. */
export function fly(hare: Hare, seconds: number): Hare {
  const rising = hare.rising - 2000 * seconds;
  return { ...hare, rising, height: hare.height + rising * seconds };
}

/** Whether it jumps in this moment. */
export function jumps(hare: Hare): boolean {
  return hare.sincePress <= 0.13 && hare.offGround <= 0.1;
}

/** The hare when nobody holds the key anymore. */
export function letGo(hare: Hare): Hare {
  return { ...hare, rising: Math.min(hare.rising, 230) };
}
