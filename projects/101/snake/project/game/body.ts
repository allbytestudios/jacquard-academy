// Draws the viper. The rules only know squares. Here, it glides from one to the next, and bends around corners.

import { type AnyNode, type Node, type Script, Sprite } from "@lasse-engine/world";
import type { Square } from "../rules/squares";

const side = 30;
const gap = 6;
interface Point { x: number; y: number }
export const placeOf = ({ column, row }: Square): Point => ({ x: 30 + column * side, y: 99 + row * side });

export class Body {
  constructor(private readonly script: Script, private readonly node: Node) {}

  /** `before` is where it was, and `part` is how much of the way from there it has gone, from 0 to 1. */
  show(before: readonly Square[], now: readonly Square[], part: number, hurt: boolean): void {
    const moved = before !== now && before.length > 0, last = before.at(-1)!, tail = now.at(-1)!;
    const left = moved && (last.column !== tail.column || last.row !== tail.row);
    const points = [...now, ...(left ? [last] : [])].map(placeOf);
    const from = moved ? (1 - part) * side : 0, to = (points.length - 1) * side - (left ? part * side : 0);

    const line = (at: number): Point => {
      const index = Math.max(0, Math.min(points.length - 2, Math.floor(at / side))), a = points[index]!, b = points[index + 1] ?? a, rest = Math.min(1, at / side - index);
      return { x: a.x + (b.x - a.x) * rest, y: a.y + (b.y - a.y) * rest };
    };
    // The middle between a point before and a point after rounds the corners.
    const at = (way: number): Point & { turn: number } => {
      const a = line(Math.max(from, way - 9)), b = line(Math.min(to, way + 9)), c = line(way);
      return { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3, turn: (Math.atan2(a.y - b.y, a.x - b.x) * 180) / Math.PI };
    };

    const count = Math.floor((to - from) / gap);
    this.fill("edge", count, "edge");
    this.fill("skin", count, "skin");
    this.fill("marks", Math.floor(count / 4), "mark");
    const thick = (way: number) => Math.min(1, 0.22 + (to - way) / (side * 2.6), 0.8 + (way - from) / (side * 2));
    // The tail is drawn first, so that the front lies above it.
    for (const name of ["edge", "skin"]) {
      this.parts(name).forEach((part, index) => {
        const way = from + (count - index) * gap;
        Object.assign(part, at(way), { scale: thick(way) * 0.25 }).find("picture", Sprite).tint = hurt ? "#8f8f8f" : "#ffffff";
      });
    }
    // The marks belong to the viper, so they move along with it.
    this.parts("marks").forEach((part, index) => {
      const way = from + (index + 0.8) * gap * 4;
      Object.assign(part, at(way), { scale: thick(way) * 0.25, visible: way < to - 8 });
    });
    Object.assign(this.node.find("head"), at(from));
  }

  private parts(name: string): readonly AnyNode[] { return this.node.find(name).children; }

  private fill(name: string, count: number, sheet: string): void {
    const layer = this.node.find(name);
    while (layer.children.length < count) this.script.world.add("game/part", layer).find("picture", Sprite).show(sheet);
    for (const part of layer.children.slice(count)) part.remove();
  }
}
