// Shows the run and hears the key. What happens in it is in update.ts and in the folder rules.

import { Box, Button, type Node, Script, Sprite, Text, type Hold } from "@lasse-engine/world";
import { newRun, type Run } from "./run";
import { update, type News } from "./update";
import type { Thing } from "./way";

/** Where the hare is on the screen, and how high up the ground is. */
const hareX = 120;
const ground = 320;

const words: Partial<Record<News, [text: string, color: string]>> = { carrot: ["+1", "#22332a"], gold: ["+3", "#8f5a00"], stumble: ["Ouch!", "#a8331f"], fall: ["Splash!", "#1d5f8a"] };

export class Game extends Script {
  /** 1 is normal. With 0.2, everything takes five times as long. */
  slow = 1;
  private keys!: Hold;
  private stage: "title" | "running" | "over" = "title";
  private run: Run = newRun();
  private pressed = false;
  private best = 0;

  override ready(): void {
    this.keys = this.takeKeys("hare", (key) => this.hear(key));
    this.screen.find("card/go", Button).on("tap", () => this.begin());
    this.say("Hop", "Tap for a small hop, hold for a high one!", "Start");
    this.show();
  }

  override update(dt: number): void {
    if (this.stage !== "running") return;
    const { run, news } = update(this.run, { pressed: this.pressed, held: this.keys.isDown("jump") }, dt * this.slow, () => this.world.random.next());
    this.pressed = false;
    this.run = run;
    for (const one of news) this.note(one);
    if (run.hearts === 0) this.end();
    this.show();
  }

  /** The node with everything in it. Its top left corner is that of the screen. */
  private get screen(): Node {
    return this.node.find("field");
  }

  private hear(key: string): void {
    if (key === "jump" && this.stage === "running") this.pressed = true;
    if (key === "go") this.begin();
  }

  private begin(): void {
    this.best = Math.max(this.best, this.run.carrots);
    this.run = newRun();
    this.pressed = false;
    this.stage = "running";
    this.screen.find("card").visible = false;
  }

  private end(): void {
    const { carrots } = this.run;
    this.stage = "over";
    this.report("finished", { carrots });
    this.say(carrots === 1 ? "1 carrot!" : `${carrots} carrots!`, carrots > this.best ? "That's your best run!" : `Your best: ${this.best}`, "Run again");
  }

  private say(title: string, text: string, button: string): void {
    this.screen.find("card").visible = true;
    this.screen.find("card/title", Text).text = title;
    this.screen.find("card/text", Text).text = text;
    this.screen.find("card/go", Button).text = button;
  }

  /** A word that rises and fades. */
  private note(news: News): void {
    const word = words[news];
    if (!word) return;
    const note = this.screen.find("note", Text), y = ground - 70 - Math.max(0, this.run.hare.height);
    Object.assign(note, { text: word[0], color: word[1], x: hareX, y, alpha: 1 });
    this.tween(note, { y: y - 35, alpha: 0 }, 0.9);
  }

  /** Brings everything on the screen in line with the run. */
  private show(): void {
    const { screen, stage, run } = this, { hare, at, safe } = run;
    screen.find("carrots", Text).text = `Carrots: ${run.carrots}`;
    for (const heart of [1, 2, 3]) screen.find(`heart${heart}`, Sprite).show(heart <= run.hearts ? "heart" : "heart-empty");

    const picture = screen.find("hare", Sprite);
    picture.y = ground - 26 - hare.height;
    picture.alpha = safe > 0 && Math.sin(30 * safe) > 0 ? 0.4 : 1;
    picture.show(stage !== "running" ? "hare-happy" : safe > 0.9 ? "hare-ouch" : hare.rising > 0 ? "hare-up" : hare.height > 0 ? "hare-down" : `hare-run-${(Math.floor(at / 32) % 4) + 1}`);

    // What's far away goes by more slowly. Each of the two has a second one behind it, for when the first has left the screen.
    for (const [name, pace, wide] of [["hills", 0.25, 1120], ["trees", 0.5, 1120]] as const) {
      const x = -((at * pace) % wide);
      screen.find(`${name}1`).x = x + wide / 2;
      screen.find(`${name}2`).x = x + wide * 1.5;
    }
    screen.find("grass").x = -(at % 140);

    const seen = run.way.things.filter((thing) => thing.at + thing.wide > at - hareX - 30 && thing.at < at - hareX + 590);
    this.place("ditch", 4, seen.filter(({ kind }) => kind === "ditch"));
    this.place("log", 6, seen.filter(({ kind }) => kind === "log"));
    this.place("carrot", 8, seen.filter(({ kind }) => kind === "carrot" || kind === "gold"));
  }

  /** There are only a few nodes of each kind. They're used again and again for what is on the screen now. */
  private place(name: string, most: number, things: readonly Thing[]): void {
    for (let index = 0; index < most; index++) {
      const node = this.screen.find(`${name}${index + 1}`), thing = things[index];
      node.visible = thing !== undefined;
      if (!thing) continue;
      node.x = thing.at + thing.wide / 2 - this.run.at + hareX;
      if (name === "ditch") {
        node.find("earth", Box).width = thing.wide;
        node.find("water", Box).width = thing.wide - 8;
      }
      if (name === "carrot") {
        node.y = ground - thing.high - 4;
        (node as Sprite).show(thing.kind === "gold" ? "carrot-gold" : "carrot");
      }
    }
  }
}
