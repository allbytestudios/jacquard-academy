import { field, type Keys } from "../game/round";

/** Where the hedgehog is after some time, with this many apples in its basket. */
export function run(x: number, keys: Keys, carried: number, seconds: number): number {
  const speed = 300 - 25 * carried;
  let way = 0;
  if (keys.isDown("left")) way = way - 1;
  if (keys.isDown("right")) way = way + 1;
  return Math.min(field.right, Math.max(field.left, x + way * speed * seconds));
}
