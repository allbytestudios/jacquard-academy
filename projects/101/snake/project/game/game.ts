// Shows the temple, and plays one move after another. The rules are in the folder rules.

import { Button, type Node, Script, Sprite, Text } from "@lasse-engine/world";
import { Snake } from "../rules/snake";
import { contains, freeSquares, isSame, type Direction, type Square } from "../rules/squares";
import { Body, placeOf } from "./body";
import { chambers, gate, mice, size, wallsOf, way } from "./chambers";

const directions: readonly string[] = ["up", "down", "left", "right"];

export class Game extends Script {
  private stage: "card" | "ready" | "playing" | "leaving" = "card";
  private snake = new Snake(way, "up");
  private before: readonly Square[] = way;
  private walls: readonly Square[] = [];
  private mouse: Square | undefined;
  private chamber = 0;
  private eaten = 0;
  private tries = 1;
  /** How much of the way to the next square is done, from 0 to 1. */
  private part = 1;
  private hurt = false;
  /** The next turns. Two quick presses are two turns, one after the other. */
  private turns: Direction[] = [];
  private then: () => void = () => {};
  private readonly drawn = new Map<string, Body>();

  override ready(): void {
    this.drawn.set("viper", new Body(this, this.screen.find("viper")));
    this.screen.find("card/go", Button).on("tap", () => this.go());
    this.world.keys.on("press", (key) => {
      if (key === "use") return this.go();
      if (!directions.includes(key) || this.stage === "card" || this.stage === "leaving") return;
      if (this.turns.length < 2) this.turns.push(key as Direction);
      if (this.stage === "ready") this.start();
    });
    this.enter();
    this.card("The viper", `The temple has 5 chambers. In each one, catch ${mice} mice. Then the gate opens, and you can leave. Don't hit a wall, and don't bite yourself!`, "Start", () => this.wait());
  }

  override update(dt: number): void {
    const { time } = this.world, speed = chambers[this.chamber]!.speed;
    if (this.stage === "playing") {
      this.part += dt * speed;
      while (this.part >= 1 && this.stage === "playing") {
        this.part -= 1;
        this.move();
      }
    } else if (this.stage === "leaving") this.part = Math.min(1, this.part + dt * speed);
    this.drawn.get("viper")!.show(this.before, this.snake.getSquares(), this.part, this.hurt);
    this.screen.find("viper/head/tongue").visible = !this.hurt && time % 1.9 < 0.28;
    for (const side of ["left", "right"]) this.screen.find(`torch-${side}/flame`).scale = 0.25 + 0.012 * Math.sin(time * 6 + (side === "left" ? 0 : 2));
    const mouse = this.screen.find("mouse");
    mouse.find("picture").scale = 0.25 + 0.008 * Math.sin(time * 9);
  }

  private get screen(): Node { return this.node.find("screen"); }

  /** Shows the chamber from its beginning. The viper is as long as it was when it came in. */
  private enter(): void {
    const chamber = chambers[this.chamber]!;
    this.snake = new Snake(way, "up");
    for (let count = 0; count < this.chamber * mice; count++) this.snake.eat();
    Object.assign(this, { before: this.snake.getSquares(), part: 1, hurt: false, eaten: 0, turns: [], walls: wallsOf(chamber) });
    const layer = this.screen.find("walls");
    for (const one of [...layer.children]) one.remove();
    for (const wall of this.walls) {
      if (isSame(wall, gate)) continue;
      const node = this.world.add("game/part", layer);
      Object.assign(node, placeOf(wall), { scale: 0.25 }).find("picture", Sprite).show(`wall-${(wall.column * 7 + wall.row * 5) % 3}`);
    }
    this.screen.find("gate", Sprite).show("gate-closed");
    this.screen.find("chamber", Text).text = `Chamber ${this.chamber + 1} of ${chambers.length}: ${chamber.name}`;
    this.showMice();
    this.putMouse();
  }

  private wait(): void {
    this.stage = "ready";
    this.say("Press a direction to begin.");
  }

  private start(): void {
    this.stage = "playing";
    this.part = 0.999;
    this.say("");
  }

  private move(): void {
    const { snake } = this, turn = this.turns.shift(), before = snake.getSquares();
    if (turn) snake.turn(turn);
    snake.move();
    const head = snake.getHead();
    const open = this.eaten >= mice && isSame(head, gate);
    if ((contains(this.walls, head) && !open) || snake.bitesItself()) return this.crash(before, snake.bitesItself());
    this.before = before;
    if (open) return this.leave();
    if (this.mouse && isSame(head, this.mouse)) {
      snake.eat();
      this.eaten++;
      this.world.sound.play("eat");
      this.showMice();
      if (this.eaten < mice) this.putMouse();
      else this.openGate();
    }
  }

  /** The viper stays where it was before this move. */
  private crash(before: readonly Square[], bitten: boolean): void {
    Object.assign(this, { before, part: 1, hurt: true, stage: "card" });
    this.snake = new Snake(before, "up");
    this.tries++;
    this.world.sound.play("crash");
    this.report("crashed", { chamber: this.chamber + 1, eaten: this.eaten, bitten });
    this.after(0.6, () => this.card(bitten ? "You've bitten yourself" : "That was a wall", `You caught ${this.eaten} of ${mice} mice. Chamber ${this.chamber + 1} starts again.`, "Try again", () => {
      this.enter();
      this.wait();
    }));
  }

  private openGate(): void {
    this.mouse = undefined;
    this.screen.find("mouse").visible = false;
    this.screen.find("gate", Sprite).show("gate-open");
    this.world.sound.play("gate");
    this.say("The gate at the top is open!");
  }

  private leave(): void {
    this.stage = "leaving";
    this.world.sound.play("chamber");
    this.after(0.5, () => {
      this.report("left", { chamber: this.chamber + 1, tries: this.tries });
      if (this.chamber + 1 < chambers.length) {
        this.chamber++;
        this.enter();
        return this.wait();
      }
      const count = this.tries;
      this.card("You're free!", `The temple lies behind you. You needed ${count} ${count === 1 ? "attempt" : "attempts"} for its 5 chambers.`, "Play again", () => {
        this.chamber = 0;
        this.tries = 1;
        this.enter();
        this.wait();
      });
    });
  }

  private putMouse(): void {
    const free = freeSquares(size, size, [...this.walls, ...this.snake.getSquares(), ...way]);
    this.mouse = free[Math.floor(this.world.random.next() * free.length)];
    const node = this.screen.find("mouse");
    node.visible = this.mouse !== undefined;
    if (!this.mouse) return;
    Object.assign(node, placeOf(this.mouse), { scale: 0.3, flipped: this.world.random.next() < 0.5 });
    this.tween(node, { scale: 1 }, 0.25);
  }

  private showMice(): void {
    for (let index = 0; index < mice; index++) this.screen.find(`mouse-${index}`).alpha = index < this.eaten ? 1 : 0.25;
  }

  private card(title: string, text: string, button: string, then: () => void): void {
    const card = this.screen.find("card");
    card.find("title", Text).text = title;
    card.find("text", Text).text = text;
    card.find("go", Button).text = button;
    Object.assign(card, { visible: true, alpha: 0 });
    this.tween(card, { alpha: 1 }, 0.25);
    this.stage = "card";
    this.then = then;
  }

  private go(): void {
    const card = this.screen.find("card");
    if (!card.visible) return;
    card.visible = false;
    this.then();
  }

  private say(text: string): void { this.screen.find("says", Text).text = text; }
}
