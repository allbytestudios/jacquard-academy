import type { Point } from "./night";

/** Remembers the way that the mother flew, newest first: one place every 4 pixels, and no more than are needed. */
export function longerWay(way: readonly Point[], mother: Point, most: number): Point[] {
  const last = way[0];
  if (last && Math.hypot(mother.x - last.x, mother.y - last.y) < 4) return [...way];
  return [{ x: mother.x, y: mother.y }, ...way].slice(0, most);
}

/** Where a little one should be: on its mother's way, each a bit further back. */
export function placeInLine(way: readonly Point[], index: number): Point {
  return way[Math.min(way.length - 1, 7 + index * 3)] ?? { x: 0, y: 0 };
}

/** Before she has flown anywhere, the way goes around her in circles that get wider. So the first little ones circle around their mother. */
export function wayAround(mother: Point, most: number): Point[] {
  return Array.from({ length: most }, (_, index) => {
    const far = 40 + index * 0.12, angle = (index * 4) / 46;
    return { x: mother.x - far * Math.cos(angle), y: mother.y - far * Math.sin(angle) };
  });
}
