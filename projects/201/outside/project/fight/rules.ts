// The rules of the battle. Nothing in this file knows about pictures or taps.

export interface Creature {
  name: string;
  health: number;
  strength: number;
  armor: number;
}

export interface Fight {
  round: number;
  fox: Creature;
  enemy: Creature;
}

/** How much health a hit takes. Armor makes it weaker, but every hit takes at least 1. */
export function damageOf(strength: number, armor: number): number {
  const damage = strength - armor;
  return damage < 1 ? 1 : damage;
}

/** The health that's left after a hit. Never less than 0. */
export function healthAfter(health: number, damage: number): number {
  return damage > health ? 0 : health - damage;
}

/** The defender as it is after a hit. The one that's passed in stays the same. */
export function hit(attacker: Creature, defender: Creature): Creature {
  const damage = damageOf(attacker.strength, defender.armor);
  return { ...defender, health: healthAfter(defender.health, damage) };
}

/** Whether a creature has no health left. */
export function isDefeated(creature: Creature): boolean {
  return creature.health === 0;
}

/** The fight after one more round: the fox attacks, and then the enemy, if it still can. */
export function playRound(fight: Fight): Fight {
  const enemy = hit(fight.fox, fight.enemy);
  const fox = isDefeated(enemy) ? fight.fox : hit(enemy, fight.fox);
  return { round: fight.round + 1, fox, enemy };
}

/** The name of the winner, or `undefined` while the fight goes on. */
export function winnerOf(fight: Fight): string | undefined {
  if (isDefeated(fight.enemy)) {
    return fight.fox.name;
  }
  if (isDefeated(fight.fox)) {
    return fight.enemy.name;
  }
  return undefined;
}
