// Shows the little ones: those that fly around, the line behind their mother, and those that fly off in fright.

import type { Node, Script } from "@lasse-engine/world";
import { Glow } from "../garden/glow";
import { between, closer, slowEnd } from "../life/smooth";
import { longerWay, placeInLine, wayAround } from "./line";
import type { Night, Point } from "./night";

interface Flight {
  from: Point;
  to: Point;
  /** From 0, when it begins, to 1. */
  age: number;
}

export class LittleOnes {
  /** Where the mother flew, and where the ones in the line are now. */
  private way: Point[] = [];
  private line: Point[] = [];
  private flights: Flight[] = [];

  constructor(private readonly script: Script & { garden: Node }) {}

  begin({ mother }: Night): void {
    this.way = wayAround(mother, 420);
    this.line = [];
    this.flights = [];
  }

  /** One has found its mother. It glides to its place from here. */
  join({ x, y }: Point): void {
    this.line.push({ x, y });
  }

  /** Only so many stay in the line. The others fly off. */
  scatter(stay: number): void {
    for (const from of this.line.splice(stay)) {
      const angle = this.script.world.random.next() * 2 * Math.PI;
      this.flights.push({ from, to: { x: from.x + 190 * Math.cos(angle), y: from.y + 190 * Math.sin(angle) }, age: 0 });
    }
  }

  show({ fireflies, mother }: Night, dt: number): void {
    const { time } = this.script.world;
    this.each("swarm", fireflies, (node, one) => {
      // They bob up and down a little.
      Object.assign(node, { x: one.x, y: one.y + 3 * Math.sin(time * 3 + one.beat * 2) });
      node.script(Glow).beat = one.beat;
    });

    this.way = longerWay(this.way, mother, 420);
    this.line = this.line.map((place, index) => closer(place, placeInLine(this.way, index), dt));
    this.each("line", this.line, (node, { x, y }, index) => {
      Object.assign(node, { x, y: y + 3 * Math.sin(time * 5 - index * 0.7) });
      Object.assign(node.script(Glow), { found: true, size: 0.72, beat: index * 0.2 });
    });

    this.flights = this.flights.map((one) => ({ ...one, age: one.age + dt / 0.8 })).filter(({ age }) => age < 1);
    this.each("flights", this.flights, (node, { from, to, age }) => {
      const part = slowEnd(age);
      Object.assign(node, { x: between(from.x, to.x, part), y: between(from.y, to.y, part), alpha: 1 - age });
    });
  }

  /** Each of them gets a node, made from the scene garden/firefly. Nodes that nobody needs now are hidden. */
  private each<One>(layer: string, all: readonly One[], show: (node: Node, one: One, index: number) => void): void {
    const parent = this.script.garden.find(layer);
    while (parent.children.length < all.length) this.script.world.add("garden/firefly", parent);
    parent.children.forEach((node, index) => {
      const one = all[index];
      node.visible = one !== undefined;
      if (one !== undefined) show(node as Node, one, index);
    });
  }
}
