// Shows the night and hears the keys. What happens in it is in update.ts and in the folder rules.

import { Button, type Hold, type Node, Script, Sprite, Text } from "@lasse-engine/world";
import { Glow } from "../garden/glow";
import { outside } from "../rules/places";
import { longerWay, placeInLine, wayAround } from "./line";
import { lightInMother, type Night, type Point } from "./night";
import { newNight, update, type News } from "./update";

export class Game extends Script {
  private keys!: Hold;
  private stage: "title" | "playing" | "over" = "title";
  private night!: Night;
  private best = 0;
  /** How bright she is now, from 0 to 1. It takes a moment to go on and off. */
  private bright = 0;
  /** The way that the mother flew. Her little ones follow it. */
  private readonly flown: { way: Point[] } = { way: [] };
  /** How often a little one has asked who's there, and how long ago. */
  private asked = { times: 0, ago: 9 };

  override ready(): void {
    this.keys = this.takeKeys("mother", (key) => key === "go" && this.stage !== "playing" && this.begin());
    this.screen.find("card/go", Button).on("tap", () => this.begin());
    this.newNight();
    this.say("Fireflies", "You're the mother firefly. Glow, and your little ones come to you. But the cat sees you too!", "Start");
    this.show(0);
  }

  override update(dt: number): void {
    if (this.stage === "playing") {
      const before = this.night, held = (key: string) => Number(this.keys.isDown(key));
      const { night, news } = update(before, { x: held("right") - held("left"), y: held("down") - held("up"), light: held("light") === 1 }, dt, () => this.world.random.next());
      this.night = night;
      this.asked.ago += dt;
      if (!this.keys.isDown("light")) this.ask();
      for (const one of news) this.note(one, before.found - night.found);
      if (night.clock === 0) this.end();
    }
    this.show(dt);
  }

  /** The node with everything in it. Its top left corner is that of the screen. */
  private get screen(): Node {
    return this.node.find("garden");
  }

  private newNight(): void {
    this.night = newNight(() => this.world.random.next());
    this.flown.way = wayAround(this.night.mother, 420);
    this.asked = { times: 0, ago: 9 };
  }

  private begin(): void {
    this.best = Math.max(this.best, this.night.found);
    this.newNight();
    this.stage = "playing";
    this.screen.find("card").visible = false;
  }

  private end(): void {
    const { found } = this.night;
    this.stage = "over";
    this.report("finished", { fireflies: found });
    this.say(found === 1 ? "1 little one is safe!" : `${found} little ones are safe!`, found > this.best ? "That's your best night!" : `Your best: ${this.best}`, "Another night");
  }

  private say(title: string, text: string, button: string): void {
    this.screen.find("card").visible = true;
    this.screen.find("card/title", Text).text = title;
    this.screen.find("card/text", Text).text = text;
    this.screen.find("card/go", Button).text = button;
  }

  /** In the dark, the little ones don't recognize their mother. The first few times, they say so. */
  private ask(): void {
    const { mother, fireflies } = this.night;
    if (this.asked.times === 4 || this.asked.ago < 1.5) return;
    const shy = fireflies.find((one) => Math.hypot(one.x - mother.x, one.y - mother.y) < 70);
    if (!shy) return;
    this.asked = { times: this.asked.times + 1, ago: 0 };
    this.rise("note3", "Who's there?", "#fff3b8", shy);
  }

  private note(news: News, lost: number): void {
    const { mother, cat } = this.night;
    if (news === "found one") this.rise("note1", "+1", "#ffe48a", mother);
    else if (news === "seen") this.rise("note2", "!", "#ff9d7d", cat);
    else this.rise("note1", lost > 0 ? `-${lost}` : "Ouch!", "#ff9d7d", mother);
  }

  /** A word that rises and fades. */
  private rise(name: string, text: string, color: string, { x, y }: Point): void {
    const note = this.screen.find(name, Text);
    Object.assign(note, { text, color, x, y: y - 30, alpha: 1 });
    this.tween(note, { y: y - 60, alpha: 0 }, 0.9);
  }

  /** Brings everything on the screen in line with the night. */
  private show(dt: number): void {
    const { screen, stage, night } = this, { mother, cat, clock, found } = night;
    const light = stage === "playing" && this.keys.isDown("light");
    this.bright = light ? Math.min(1, this.bright + dt * 6) : Math.max(0, this.bright - dt * 6);

    screen.find("count", Text).text = `With you: ${found}`;
    screen.find("clock", Text).text = `Dawn in ${Math.ceil(clock)} s`;
    screen.find("clock", Text).color = clock < 10 ? "#a8331f" : "#22332a";

    // Each picture has several cells beside each other. The mother's first four are her wings.
    const time = this.world.time, flap = (from: number, count: number, speed: number) => from + (Math.floor(time * speed) % count);
    const picture = this.put("mother", mother, mother.flipped);
    picture.show("mother", stage === "over" ? flap(7, 2, 10) : night.safe > 0.9 ? flap(5, 2, 14) : flap(0, 4, 16));
    picture.alpha = night.safe > 0 && Math.sin(30 * night.safe) > 0 ? 0.4 : 1;

    // Her light, and the darkness with a hole in it where the light is
    const tail = outside(lightInMother, mother);
    this.put("light", tail, mother.flipped).show(light || stage === "over" ? "light-on" : "light-off");
    const dark = 1 - 0.55 * Math.max(0, 1 - clock / 12);
    this.put("night-dim", tail, false).alpha = (1 - this.bright) * dark;
    this.put("night-lit", tail, false).alpha = this.bright * dark;

    const facesLeft = cat.goal.x < cat.x, pose = cat.mood === "looks" ? flap(4, 2, 3) : cat.mood === "hunts" ? flap(6, 4, 13) : flap(0, 4, 5);
    this.put("cat", cat, facesLeft).show("cat", pose);
    // Seen through the darkness: a bit of the cat, and its eyes
    this.put("cat-shadow", cat, facesLeft).show("cat", pose);
    this.put("cat-eyes", cat, facesLeft).show("cat-eyes", cat.mood === "hunts" ? 2 : 0);

    this.showLine();
    this.showFireflies();
  }

  private put(name: string, { x, y }: Point, flipped: boolean): Sprite {
    const sprite = this.screen.find(name, Sprite);
    Object.assign(sprite, { x, y, flipped });
    return sprite;
  }

  /** Each firefly is the scene garden/firefly. When there are more of them than ever before, another one is made from it. */
  private showFireflies(): void {
    const { fireflies } = this.night, swarm = this.screen.find("swarm");
    while (swarm.children.length < fireflies.length) this.world.add("garden/firefly", swarm);
    swarm.children.forEach((node, index) => {
      const one = fireflies[index];
      node.visible = one !== undefined;
      if (!one) return;
      node.x = one.x;
      node.y = one.y;
      node.script(Glow).beat = one.beat;
    });
  }

  /** The ones that have found their mother. They fly behind her, each at its place on her way. */
  private showLine(): void {
    const { found, mother } = this.night, line = this.screen.find("line");
    this.flown.way = longerWay(this.flown.way, mother, 420);
    while (line.children.length < found) this.world.add("garden/firefly", line);
    line.children.forEach((node, index) => {
      node.visible = index < found;
      Object.assign(node, placeInLine(this.flown.way, index));
      Object.assign(node.script(Glow), { found: true, size: 0.72, beat: index * 0.2 });
    });
  }
}
