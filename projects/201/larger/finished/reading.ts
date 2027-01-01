// Turns text into creatures.
import type { Creature } from "./rules";

export interface Reading {
  creatures: Creature[];
  problems: string[];
}

/** Reads one line, such as "Bear, 19, 4, 0". Throws an error if it isn't a name and three numbers. */
export function readCreature(line: string): Creature {
  const parts = line.split(",").map((part) => part.trim());
  const [health, strength, armor] = parts.slice(1).map(Number);
  if (parts.length !== 4 || Number.isNaN(health) || Number.isNaN(strength) || Number.isNaN(armor)) {
    throw new Error(`"${line}" has to be a name and three numbers`);
  }
  return { name: parts[0]!, health: health!, strength: strength!, armor: armor! };
}

/** Reads a text with one creature in each line. Lines that can't be read are left out, and named in `problems`. */
export function readAll(text: string): Reading {
  const creatures: Creature[] = [];
  const problems: string[] = [];
  for (const line of text.trim().split("\n")) {
    try {
      creatures.push(readCreature(line));
    } catch (error) {
      problems.push(error instanceof Error ? error.message : String(error));
    }
  }
  return { creatures, problems };
}

/** The creature with this name. Throws an error if there is none. */
export function creatureNamed(creatures: Creature[], name: string): Creature {
  const found = creatures.find((creature) => creature.name === name);
  if (found === undefined) {
    const names = creatures.map((creature) => creature.name).join(", ");
    throw new Error(`There is no creature called "${name}". There are: ${names}`);
  }
  return found;
}
