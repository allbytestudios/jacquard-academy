import type { Creature } from "./rules";

/** Calculates the gold for winning against an enemy. Strong enemies have more of it. */
export class GoldCalculator {
  private enemy: Creature;

  constructor(enemy: Creature) {
    this.enemy = enemy;
  }

  calculate(): number {
    return 5 + this.enemy.strength * 3;
  }
}
