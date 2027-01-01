// Everything that had no better place.
import { winnerOf, type Creature, type Fight } from "./rules";

function describeCreature(creature: Creature): string {
  return `${creature.name} ${creature.health}`;
}

/** The gold for winning against this enemy. Strong enemies have more of it. */
function goldFor(enemy: Creature): number {
  return 5 + enemy.strength * 3;
}

/** One line about how both are doing. */
export function describeFight(fight: Fight): string {
  return `${describeCreature(fight.fox)}, ${describeCreature(fight.enemy)}`;
}

/** One line for the end of a fight. */
export function endOfFight(fight: Fight): string {
  const winner = winnerOf(fight);
  if (winner === fight.fox.name) {
    return `The ${winner} has won ${goldFor(fight.enemy)} gold!`;
  }
  return `The ${winner} has won!`;
}
