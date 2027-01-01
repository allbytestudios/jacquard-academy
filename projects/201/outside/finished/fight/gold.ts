import type { Creature } from "./rules";

/** The gold for winning against this enemy. Strong enemies have more of it. */
export function goldFor(enemy: Creature): number {
  return 5 + enemy.strength * 3;
}
