import { garden, type Firefly } from "../game/night";

/** A new firefly. `chance` gives a number from 0 up to 1, another one each time. */
export function newFirefly(chance: () => number): Firefly {
  return { x: 240, y: 200, way: 0, beat: 0 };
}
