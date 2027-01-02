import type { Cat, Night } from "../game/night";

/** Which cell of a picture to show after this many seconds, if it shows so many of them per second. After the last one, it begins again. */
export function cellAt(cells: readonly number[], seconds: number, perSecond: number): number {
  return cells[Math.floor(seconds * perSecond) % cells.length]!;
}

/** What the mother does at the moment. `speed` is in pixels per second. */
export function motherPose(night: Night, speed: number): "hover" | "fly" | "caught" {
  if (night.safe > 0.9) return "caught";
  return speed > 5 ? "fly" : "hover";
}

/** What the cat does at the moment. */
export function catPose(cat: Cat): "stroll" | "look" | "hunt" {
  if (cat.mood === "hunts") return "hunt";
  return cat.mood === "looks" ? "look" : "stroll";
}
