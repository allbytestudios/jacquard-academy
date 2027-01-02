// What a night in the garden is made of. Places are in pixels from the top left corner of the garden. The screen only shows a part of it.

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

/** How large the garden is, and the screen with the bar at its top. */
export const size = { w: 720, h: 840 };
export const screen = { w: 480, h: 560, bar: 38 };

/** The part of the garden where things can be. */
export const garden = { left: 20, right: 700, top: 24, bottom: 820 };

export const hedges: readonly Box[] = [
  { x: 90, y: 110, w: 120, h: 26 },
  { x: 330, y: 60, w: 26, h: 130 },
  { x: 500, y: 120, w: 130, h: 26 },
  { x: 90, y: 250, w: 26, h: 130 },
  { x: 220, y: 270, w: 130, h: 26 },
  { x: 440, y: 260, w: 26, h: 130 },
  { x: 560, y: 330, w: 110, h: 26 },
  { x: 130, y: 470, w: 150, h: 26 },
  { x: 380, y: 480, w: 26, h: 130 },
  { x: 520, y: 470, w: 26, h: 110 },
  { x: 220, y: 600, w: 26, h: 130 },
  { x: 60, y: 690, w: 110, h: 26 },
  { x: 430, y: 700, w: 150, h: 26 },
  { x: 620, y: 590, w: 26, h: 110 },
];

/** Where the light is, measured from the mother's middle. It's the end of her tail. */
export const lightInMother: Point = { x: -15, y: 7 };
