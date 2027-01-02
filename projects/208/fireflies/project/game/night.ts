// What a night in the garden is made of. Places are in pixels from the top left corner of the screen, which is 480 wide and 560 high.

export interface Point {
  x: number;
  y: number;
}

/** A place that other things can be measured from. If it's flipped, left and right are the other way around. */
export interface Place extends Point {
  flipped: boolean;
}

/** `r` is the radius: how far it is from the middle to the edge. */
export interface Circle extends Point {
  r: number;
}

/** A box with its top left corner at x and y, its width and its height. */
export interface Box extends Point {
  w: number;
  h: number;
}

export interface Firefly extends Point {
  /** The direction that it flies in, from 0 to 360. */
  way: number;
  /** When it glows, in seconds from 0 to 3. Two with the same number glow at the same time. */
  beat: number;
}

export interface Cat extends Point {
  /** It strolls through the garden, looks for a light that it has seen, or hunts the mother. */
  mood: "strolls" | "looks" | "hunts";
  goal: Point;
  /** Seconds until it thinks of something else. */
  wait: number;
}

export interface Night {
  mother: Place;
  cat: Cat;
  fireflies: readonly Firefly[];
  /** How many little ones fly behind their mother. */
  found: number;
  /** Seconds until dawn, and until the next firefly comes. */
  clock: number;
  nextIn: number;
  /** Seconds in which the cat leaves the mother alone, after it has caught it. */
  safe: number;
}

/** The part of the garden where things can be. */
export const garden = { left: 20, right: 460, top: 60, bottom: 540 };

export const hedges: readonly Box[] = [
  { x: 90, y: 130, w: 120, h: 26 },
  { x: 300, y: 130, w: 26, h: 130 },
  { x: 90, y: 250, w: 26, h: 130 },
  { x: 200, y: 300, w: 110, h: 26 },
  { x: 380, y: 340, w: 26, h: 110 },
  { x: 170, y: 430, w: 130, h: 26 },
];

/** Where the light is, measured from the mother's middle. It's the end of her tail. */
export const lightInMother: Point = { x: -15, y: 7 };
