// One step closer to the fox. The wolf and the bear will both use it.

import { isRock, type Movement, type Square } from "../game/board";

/** The next square on the way to another one. It takes the longer direction first. */
export function oneStepCloser([x, y]: Square, [toX, toY]: Square): Square {
  return [x, y];
}

export const chase: Movement = {
  state: "chases",
  goesNow: true,
  next(from, board) {
    return { square: from, movement: this };
  },
};
