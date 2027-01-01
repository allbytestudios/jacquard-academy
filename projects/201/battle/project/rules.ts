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

/** The fight after one more round: the fox attacks, and then the enemy. */
export function playRound(fight: Fight): Fight {
  const f = fight.fox;
  const e = fight.enemy;
  e.health = e.health - f.strength;
  f.health = f.health - e.strength;
  fight.round = fight.round + 1;
  return fight;
}

/** The name of the winner, or `undefined` while the fight goes on. */
export function winnerOf(fight: Fight): string | undefined {
  return undefined;
}
