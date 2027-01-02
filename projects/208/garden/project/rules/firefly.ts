import { garden, type Firefly } from "../game/night";

/** A new firefly. `chance` gives a number from 0 up to 1, another one each time. */
export function newFirefly(chance: () => number): Firefly {
  return {
    x: garden.left + chance() * (garden.right - garden.left),
    y: garden.top + chance() * (garden.bottom - garden.top),
    way: chance() * 360,
    beat: chance() * 3,
  };
}
