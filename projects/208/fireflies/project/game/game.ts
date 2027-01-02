// Shows the night and hears the keys. What happens in it is in update.ts and in the folder rules.

import { Button, type Hold, type Node, Script, Sprite, Text } from "@lasse-engine/world";
import { Glow } from "../garden/glow";
import { outside } from "../rules/places";
import { lanternInMouse, type Night, type Point } from "./night";
import { newNight, update, type News } from "./update";

export class Game extends Script {
  private keys!: Hold;
  private stage: "title" | "playing" | "over" = "title";
  private night!: Night;
  private best = 0;
  /** How bright the lantern is now, from 0 to 1. It takes a moment to go on and off. */
  private bright = 0;
  private walked = 0;

  override ready(): void {
    this.keys = this.takeKeys("mouse", (key) => key === "go" && this.stage !== "playing" && this.begin());
    this.screen.find("card/go", Button).on("tap", () => this.begin());
    this.night = newNight(() => this.world.random.next());
    this.say("Fireflies", "Your light brings them closer, but the cat sees it too!", "Start");
    this.show(0);
  }

  override update(dt: number): void {
    if (this.stage === "playing") {
      const before = this.night, held = (key: string) => Number(this.keys.isDown(key));
      const { night, news } = update(before, { x: held("right") - held("left"), y: held("down") - held("up"), light: held("light") === 1 }, dt, () => this.world.random.next());
      this.night = night;
      this.walked += Math.hypot(night.mouse.x - before.mouse.x, night.mouse.y - before.mouse.y);
      for (const one of news) this.note(one, before.jar - night.jar);
      if (night.clock === 0) this.end();
    }
    this.show(dt);
  }

  /** The node with everything in it. Its top left corner is that of the screen. */
  private get screen(): Node {
    return this.node.find("garden");
  }

  private begin(): void {
    this.best = Math.max(this.best, this.night.jar);
    this.night = newNight(() => this.world.random.next());
    this.stage = "playing";
    this.screen.find("card").visible = false;
  }

  private end(): void {
    const { jar } = this.night;
    this.stage = "over";
    this.report("finished", { fireflies: jar });
    this.say(jar === 1 ? "1 firefly!" : `${jar} fireflies!`, jar > this.best ? "That's your best night!" : `Your best: ${this.best}`, "Another night");
  }

  private say(title: string, text: string, button: string): void {
    this.screen.find("card").visible = true;
    this.screen.find("card/title", Text).text = title;
    this.screen.find("card/text", Text).text = text;
    this.screen.find("card/go", Button).text = button;
  }

  /** A word that rises and fades. */
  private note(news: News, lost: number): void {
    const { mouse, cat } = this.night, from = news === "seen" ? cat : mouse;
    const note = this.screen.find(news === "seen" ? "note2" : "note1", Text);
    Object.assign(note, { text: news === "caught a firefly" ? "+1" : news === "seen" ? "!" : lost > 0 ? `-${lost}` : "Hey!", color: news === "caught a firefly" ? "#ffe48a" : "#ff9d7d", x: from.x, y: from.y - 26, alpha: 1 });
    this.tween(note, { y: from.y - 56, alpha: 0 }, 0.9);
  }

  /** Brings everything on the screen in line with the night. */
  private show(dt: number): void {
    const { screen, stage, night } = this, { mouse, cat, clock, jar } = night;
    const light = stage === "playing" && this.keys.isDown("light");
    this.bright = light ? Math.min(1, this.bright + dt * 6) : Math.max(0, this.bright - dt * 6);

    screen.find("jar", Text).text = `In the jar: ${jar}`;
    screen.find("clock", Text).text = `Dawn in ${Math.ceil(clock)} s`;
    screen.find("clock", Text).color = clock < 10 ? "#a8331f" : "#22332a";

    const picture = this.put("mouse", mouse, mouse.flipped);
    picture.show(stage === "over" ? "mouse-happy" : night.safe > 0.8 ? "mouse-caught" : this.walked === 0 ? "mouse-stand" : `mouse-run-${(Math.floor(this.walked / 14) % 2) + 1}`);
    picture.alpha = night.safe > 0 && Math.sin(30 * night.safe) > 0 ? 0.4 : 1;

    // The lantern, and the darkness with a hole in it where the light is
    const lantern = outside(lanternInMouse, mouse);
    this.put("lantern", lantern, mouse.flipped).show(light ? "lantern-on" : "lantern-off");
    screen.find("lantern").visible = stage !== "over";
    const dark = 1 - 0.55 * Math.max(0, 1 - clock / 12);
    this.put("night-dim", lantern, false).alpha = (1 - this.bright) * dark;
    this.put("night-lit", lantern, false).alpha = this.bright * dark;

    const facesLeft = cat.goal.x < cat.x, step = (Math.floor(this.world.time * (cat.mood === "hunts" ? 8 : 4)) % 2) + 1;
    const pose = cat.mood === "looks" ? "cat-looks" : cat.mood === "hunts" ? `cat-hunts-${step}` : `cat-stroll-${step}`;
    this.put("cat", cat, facesLeft).show(pose);
    // Seen through the darkness: a bit of the cat, and its eyes
    this.put("cat-shadow", cat, facesLeft).show(pose);
    this.put("cat-eyes", cat, facesLeft).show(cat.mood === "hunts" ? "cat-eyes-hunt" : "cat-eyes-calm");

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
}
