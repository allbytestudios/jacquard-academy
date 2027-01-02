// Explosions and splashes: 8 pictures, one after another, and then they're gone.

import { type AnyNode, type Node, type Script, Sprite } from "@lasse-engine/world";

interface Effect { node: AnyNode; sheet: string; age: number }
const cells = 8;
const seconds = 0.7;

export class Effects {
  private all: Effect[] = [];

  constructor(private readonly script: Script) {}

  /** `wait` is in seconds. */
  add(sea: Node, sheet: "blast" | "splash", place: { x: number; y: number }, wait: number, scale: number): void {
    const node = this.script.world.add("game/mark", sea.find("effects"));
    Object.assign(node, { ...place, scale, visible: false });
    this.all.push({ node, sheet, age: -wait });
  }

  update(dt: number): void {
    for (const one of this.all) {
      one.age += dt;
      one.node.visible = one.age >= 0 && one.age < seconds;
      if (one.node.visible) one.node.find("picture", Sprite).show(one.sheet, Math.floor((one.age / seconds) * cells));
      else if (one.age > 0) one.node.remove();
    }
    this.all = this.all.filter(({ age }) => age < seconds);
  }
}
