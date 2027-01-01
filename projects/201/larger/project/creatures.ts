import type { Creature } from "./rules";

export const fox: Creature = { name: "Fox", health: 12, strength: 5, armor: 1 };

/** One line for each enemy: name, health, strength, armor. */
export const enemyList = `
Owl, 8, 3, 0
Wolf, many, 4, 1
Bear, 19, 4, 0
`;
