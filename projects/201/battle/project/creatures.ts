import type { Creature } from "./rules";

export const fox: Creature = { name: "Fox", health: 12, strength: 5, armor: 1 };

export const enemies: Record<string, Creature> = {
  owl: { name: "Owl", health: 8, strength: 3, armor: 0 },
  wolf: { name: "Wolf", health: 14, strength: 4, armor: 1 },
  bear: { name: "Bear", health: 19, strength: 4, armor: 0 },
};
