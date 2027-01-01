// The animals of the game, and what the player reads about them. There is room for four.

import type { Kind } from "../game/board";
import { owl } from "./owl";

/** Each name needs a picture in game.json. The areas are blue, purple, yellow and green, in this order. */
export const animals: Kind[] = [
  { name: "owl", movement: owl, rule: "flies along the blue row" },
];
