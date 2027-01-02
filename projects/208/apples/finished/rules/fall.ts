import type { Falling } from "../game/round";

/** The apple as it is after some time, such as 1/60 of a second. */
export function fall(one: Falling, seconds: number): Falling {
  if (one.shakes > 0) return { ...one, shakes: one.shakes - seconds };
  return { ...one, y: one.y + one.speed * seconds };
}
