// What a round is made of. Places are in pixels from the top left corner of the screen, which is 400 wide and 640 high.

export type Action = "left" | "right" | "empty";

/** Says which keys are down right now. */
export interface Keys {
  isDown(action: Action): boolean;
}

/** An apple or a pine cone. */
export interface Falling {
  kind: "apple" | "cone";
  x: number;
  y: number;
  /** How many pixels it falls in one second. */
  speed: number;
  /** How many seconds it still shakes in the tree before it falls. */
  shakes: number;
}

export interface Round {
  /** Where the hedgehog is. */
  x: number;
  /** Apples in the basket, and those in the cart. */
  carried: number;
  home: number;
  /** Seconds that are left. */
  clock: number;
  /** Seconds until the next apple, and until the hedgehog isn't dizzy anymore. */
  nextIn: number;
  dizzy: number;
  falling: readonly Falling[];
}

/** The height of the tree, the basket and the ground, how far the hedgehog can go, and where the cart begins. */
export const field = { tree: 120, basket: 512, ground: 588, left: 34, right: 366, cart: 318 };

/** How many apples fit into the basket. */
export const most = 8;

export function newRound(): Round {
  return { x: 200, carried: 0, home: 0, clock: 60, nextIn: 0.5, dizzy: 0, falling: [] };
}

export function atCart(round: Round): boolean {
  return round.x >= field.cart;
}
