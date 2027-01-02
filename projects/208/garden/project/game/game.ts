// Shows the night and hears the keys. What happens in it is in update.ts and rules. How it moves and sounds is in life.

import { type AnyNode, Button, type Hold, type Node, Script, Sound, Sprite, Text } from "@lasse-engine/world";
import { cameraAt } from "../life/camera";
import { catPose, cellAt, motherPose } from "../life/poses";
import { between, closer, slowEnd } from "../life/smooth";
import { cricketsFor, passed } from "../life/sounds";
import { outside } from "../rules/places";
import { LittleOnes } from "./little-ones";
import * as movements from "./movements";
import { lightInMother, type Night, type Point } from "./night";
import { newNight, update, type News } from "./update";

export class Game extends Script {
  private keys!: Hold;
  private stage: "title" | "playing" | "over" = "title";
  private night!: Night;
  private best = 0;
  private bright = 0;
  private speed = 0;
  /** How many were caught shortly after each other, and how long ago the last one was. */
  private streak = { count: 0, ago: 9 };
  /** How long the mother and the cat have been doing what they do. */
  private readonly doing = { mother: { name: "", seconds: 0 }, cat: { name: "", seconds: 0 } };
  private cardAge = 1;
  private shakes = 0;
  private bounce = 0;
  private wasLight = false;
  private camera: Point = { x: 0, y: 0 };
  private readonly littleOnes = new LittleOnes(this);
  /** How often the little ones have said something in this night, and how long ago. */
  private words = { who: 0, mama: 0, ago: 9 };

  override ready(): void {
    this.keys = this.takeKeys("mother", (key) => key === "go" && this.stage !== "playing" && this.begin());
    this.ui.find("card/go", Button).on("tap", () => this.begin());
    this.reset();
    this.say("Fireflies", "You're the mother firefly. Glow, and your little ones come to you. But the cat sees you too!", "Start");
    this.show(0);
  }

  override update(dt: number): void {
    if (this.stage === "playing") {
      const before = this.night, held = (key: string) => Number(this.keys.isDown(key)), light = held("light") === 1;
      const { night, news } = update(before, { x: held("right") - held("left"), y: held("down") - held("up"), light }, dt, () => this.world.random.next());
      this.night = night;
      this.speed = Math.hypot(night.mother.x - before.mother.x, night.mother.y - before.mother.y) / dt;
      this.words.ago += dt;
      if (!light && this.words.who < 4 && this.words.ago > 1.5) {
        const shy = night.fireflies.find((one) => Math.hypot(one.x - night.mother.x, one.y - night.mother.y) < 70);
        if (shy) this.saysA("who", "Who's there?", shy);
      }
      if (light !== this.wasLight) this.hear(light ? "light-on" : "light-off");
      if (night.cat.mood === "looks" && before.cat.mood === "strolls") this.hear("curious", this.garden.find("cat"));
      this.wasLight = light;
      this.streak.ago += dt;
      for (const one of news) this.happened(one, before.found - night.found);
      if (night.clock === 0) this.end();
    }
    this.show(dt);
  }

  /** Everything that moves with the garden, and everything that stays on the screen. */
  get garden(): Node { return this.node.find("stage/garden"); }
  private get ui(): Node { return this.node.find("stage/screen"); }

  private reset(): void {
    this.night = newNight(() => this.world.random.next());
    this.littleOnes.begin(this.night);
    this.words = { who: 0, mama: 0, ago: 9 };
    this.camera = cameraAt(this.night.mother);
    this.streak = { count: 0, ago: 9 };
  }

  private begin(): void {
    this.best = Math.max(this.best, this.night.found);
    this.reset();
    this.stage = "playing";
    this.ui.find("card").visible = false;
    this.hear("start");
  }

  private end(): void {
    const { found } = this.night;
    this.stage = "over";
    this.speed = 0;
    this.hear("dawn");
    this.report("finished", { fireflies: found });
    this.say(found === 1 ? "1 little one is safe!" : `${found} little ones are safe!`, found > this.best ? "That's your best night!" : `Your best: ${this.best}`, "Another night");
  }

  private say(title: string, text: string, button: string): void {
    const card = this.ui.find("card");
    card.visible = true;
    card.find("title", Text).text = title;
    card.find("text", Text).text = text;
    card.find("go", Button).text = button;
    this.cardAge = 0;
  }

  private hear(sound: string, from?: AnyNode, volume = 1): void {
    this.world.sound.play(sound, { volume, ...(from && { from, reach: 700 }) });
  }

  /** The first few times, the little ones say what they think. */
  private saysA(word: "who" | "mama", text: string, at: Point): void {
    this.words[word]++;
    this.words.ago = 0;
    this.note("note3", text, "#fff3b8", at);
  }

  private happened(news: News, lost: number): void {
    const { night, streak } = this;
    if (news === "found one") {
      // Each one that quickly follows another sounds a bit higher.
      streak.count = streak.ago < 1.6 ? Math.min(6, streak.count + 1) : 1;
      streak.ago = 0;
      this.bounce = 1;
      this.littleOnes.join(night.mother);
      this.hear(`caught-${streak.count}`);
      if (this.words.mama < 3 && this.words.ago > 1) this.saysA("mama", "Mama!", night.mother);
    } else if (news === "seen") {
      this.note("note2", "!", "#ff9d7d", night.cat);
      this.hear("seen", this.garden.find("cat"), 1.6);
    } else {
      this.note("note1", lost > 0 ? `-${lost}` : "Ouch!", "#ff9d7d", night.mother);
      this.hear("pounce");
      this.shakes = 0.35;
      this.littleOnes.scatter(night.found);
    }
  }

  /** A word that rises and fades. */
  private note(name: string, text: string, color: string, at: Point): void {
    const note = this.garden.find(name, Text);
    Object.assign(note, { text, color, x: at.x, y: at.y - 28, alpha: 1 });
    this.tween(note, { y: at.y - 60, alpha: 0 }, 0.9);
  }

  private show(dt: number): void {
    const { garden, ui, night, stage } = this, { mother, cat, clock } = night;
    const light = stage === "playing" && this.keys.isDown("light");
    this.bright = light ? Math.min(1, this.bright + dt * 6) : Math.max(0, this.bright - dt * 4);

    // The camera looks a bit ahead. To show another part of the garden, the garden moves the other way.
    const ahead = this.speed > 5 ? (mother.flipped ? -45 : 45) : 0, goal = cameraAt({ x: mother.x + ahead, y: mother.y });
    this.camera = closer(this.camera, goal, dt);
    this.shakes = Math.max(0, this.shakes - dt);
    garden.x = -this.camera.x + Math.sin(this.shakes * 90) * this.shakes * 22;
    garden.y = -this.camera.y;

    // In the air, nobody stands quite still.
    const sway = 2.5 * Math.sin(this.world.time * 4);
    const hero = this.put("mother", { x: mother.x, y: mother.y + sway }, mother.flipped);
    hero.show("mother", this.does("mother", stage === "over" ? "happy" : motherPose(night, this.speed), dt));
    hero.alpha = night.safe > 0 && Math.sin(30 * night.safe) > 0 ? 0.4 : 1;

    const tail = outside(lightInMother, mother), flicker = 0.03 * Math.sin(this.world.time * 9) + 0.02 * Math.sin(this.world.time * 23);
    this.put("light", { x: tail.x, y: tail.y + sway }, mother.flipped).show(light || stage === "over" ? "light-on" : "light-off");
    const dark = 1 - 0.55 * Math.max(0, 1 - clock / 12);
    this.put("night-dim", tail, false).alpha = (1 - this.bright) * dark;
    this.put("night-lit", tail, false).alpha = this.bright * dark * (0.96 + flicker);

    const left = cat.goal.x < cat.x, cell = this.does("cat", catPose(cat), dt);
    for (const name of ["cat", "cat-shadow"]) this.put(name, cat, left).show("cat", cell);
    // Its eyes are seen through the darkness. Now and then, it blinks.
    this.put("cat-eyes", cat, left).show("cat-eyes", cat.mood === "hunts" ? 2 : this.world.time % 2.5 < 0.13 ? 1 : 0);
    const crickets = this.node.find("stage/crickets", Sound);
    crickets.volume += (cricketsFor(cat.mood) - crickets.volume) * Math.min(1, dt * 5);

    this.cardAge = Math.min(1, this.cardAge + dt * 2);
    ui.find("card").y = between(-130, 250, slowEnd(this.cardAge));
    this.littleOnes.show(night, dt);

    ui.find("count", Text).text = `With you: ${night.found}`;
    this.bounce = Math.max(0, this.bounce - dt * 4);
    ui.find("count-picture").scale = 1 + 0.5 * Math.sin(this.bounce * Math.PI);
    ui.find("clock", Text).text = `Dawn in ${Math.ceil(clock)} s`;
    ui.find("clock", Text).color = clock < 10 ? "#a8331f" : "#22332a";
  }

  private put(name: string, { x, y }: Point, flipped: boolean): Sprite {
    const sprite = this.garden.find(name, Sprite);
    Object.assign(sprite, { x, y, flipped });
    return sprite;
  }

  /** Goes on with a movement, lets its sounds be heard, and gives the cell to show. */
  private does(who: "mother" | "cat", name: string, dt: number): number {
    const now = this.doing[who];
    if (now.name !== name) Object.assign(now, { name, seconds: 0 });
    const { cells, perSecond, sounds = [] } = (movements[who] as Record<string, movements.Movement>)[name]!, before = now.seconds;
    now.seconds += dt;
    for (const { sound, cell, volume = 1 } of this.stage === "playing" ? sounds : []) {
      if (passed(before, now.seconds, cell / perSecond, cells.length / perSecond)) this.hear(sound, this.garden.find(who), volume);
    }
    return cellAt(cells, now.seconds, perSecond);
  }
}
