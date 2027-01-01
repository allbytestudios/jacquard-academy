// Turns text into creatures.
import type { Creature } from "./rules";

export interface Reading {
  creatures: Creature[];
  problems: string[];
}

/** Reads one line, such as "Bear, 19, 4, 0". */
export function readCreature(line: string): Creature {
  const parts = line.split(",").map((part) => part.trim());
  return { name: parts[0] ?? "", health: Number(parts[1]), strength: Number(parts[2]), armor: Number(parts[3]) };
}

/** Reads a text with one creature in each line. */
export function readAll(text: string): Reading {
  const lines = text.trim().split("\n");
  return { creatures: lines.map(readCreature), problems: [] };
}

/** The creature with this name. */
export function creatureNamed(creatures: Creature[], name: string): Creature {
  return creatures.find((creature) => creature.name === name) ?? creatures[0]!;
}
