// One step closer to the fox. The wolf and the bear both use it.

import { isRock, type Movement, type Square } from "../game/board";

/** The next square on the way to another one. It takes the longer direction first. */
export function oneStepCloser([x, y]: Square, [toX, toY]: Square): Square {
  const right = toX - x;
  const down = toY - y;
  return Math.abs(right) >= Math.abs(down) ? [x + Math.sign(right), y] : [x, y + Math.sign(down)];
}

export const chase: Movement = {
  state: "chases",
  goesNow: true,
  next(from, board) {
    const closer = oneStepCloser(from, board.fox);
    return { square: isRock(closer, board) ? from : closer, movement: this };
  },
};
