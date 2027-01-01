// The animals of the game, and what the player reads about them. There is room for four.

import type { Kind } from "../game/board";
import { bear } from "./bear";
import { crow } from "./crow";
import { owl } from "./owl";
import { wolf } from "./wolf";

/** Each name needs a picture in game.json. The areas are blue, purple, yellow and green, in this order. */
export const animals: Kind[] = [
  { name: "owl", movement: owl, rule: "flies along the blue row" },
  { name: "wolf", movement: wolf, rule: "chases you every second turn" },
  { name: "bear", movement: bear, rule: "wakes in yellow, then chases" },
  { name: "crow", movement: crow, rule: "flies diagonally" },
];
