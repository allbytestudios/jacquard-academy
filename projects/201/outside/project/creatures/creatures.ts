import type { Creature } from "../fight/rules";

export const fox: Creature = { name: "Fox", health: 12, strength: 5, armor: 1 };

export const enemies: Creature[] = [
  { name: "Owl", health: 8, strength: 3, armor: 0 },
  { name: "Wolf", health: 14, strength: 4, armor: 1 },
  { name: "Bear", health: 24, strength: 4, armor: 0 },
];
