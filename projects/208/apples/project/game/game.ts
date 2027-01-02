// Shows the round and hears the keys. What happens in it is in update.ts and in the folder rules.

import { Button, type Node, Script, Sprite, Text, type Hold } from "@lasse-engine/world";
import { press } from "../rules/press";
import { cardOf, first, next, type Happened, type Stage } from "../rules/stage";
import { atCart, newRound, type Action, type Round } from "./round";
import { update, type News } from "./update";

const isAction = (name: string): name is Action => name === "left" || name === "right" || name === "empty";

export class Game extends Script {
  /** How often the game is updated in a second. With a small number, it's like on a slow computer. */
  updates = 60;
  private keys!: Hold;
  private stage: Stage = first;
  private round: Round = newRound();
  private best = 0;
  /** Seconds since the last update. */
  private waited = 0;
  private walked = 0;
  private spots = 0;

  override ready(): void {
    this.keys = this.takeKeys("hedgehog", (key) => this.hear(key));
    for (const name of ["card/go", "pause"]) this.screen.find(name, Button).on("tap", () => this.change("go"));
    this.show();
  }

  override update(dt: number): void {
    this.waited += dt;
    // A tiny bit less, because numbers such as 1/60 aren't exact.
    if (this.waited < 1 / this.updates - 0.001) return;
    const seconds = this.waited;
    this.waited = 0;
    if (this.stage !== "playing") return;
    const before = this.round;
    const { round, news } = update(before, this.keys, seconds, () => this.world.random.next());
    this.round = round;
    for (const one of news) this.tell(one, before);
    if (round.clock === 0) this.change("time is up");
    this.turnTo(before.x);
    this.show();
  }

  /** The node with everything in it. Its top left corner is that of the screen. */
  private get screen(): Node {
    return this.node.find("field");
  }

  private hear(key: string): void {
    if (key === "go") return this.change("go");
    if (this.stage !== "playing" || this.round.dizzy > 0 || !isAction(key)) return;
    const before = this.round;
    this.round = press(before, key);
    if (this.round.home > before.home) this.note(`+${this.round.home - before.home}`, 345, 490, "#1f5b38");
    this.turnTo(before.x);
    this.show();
  }

  private change(happened: Happened): void {
    const before = this.stage;
    this.stage = next(before, happened);
    if (this.stage === before) return;
    if (this.stage === "playing" && before !== "paused") {
      this.best = Math.max(this.best, this.round.home);
      this.round = newRound();
    }
    this.show();
    if (this.stage === "over") this.report("finished", { apples: this.round.home });
  }

  private tell({ what, x }: News, before: Round): void {
    if (what === "caught") this.note("+1", x, 480, "#22332a");
    if (what === "full") this.note("Full!", x, 480, "#a8331f");
    if (what === "hit") this.note(before.carried > 0 ? `-${before.carried}` : "Ouch!", x, 480, "#a8331f");
    if (what !== "missed") return;
    this.spots = (this.spots % 4) + 1;
    const spot = this.screen.find(`spot${this.spots}`, Sprite);
    spot.x = x;
    spot.alpha = 1;
    this.tween(spot, { alpha: 0 }, 1.5, { curve: "slow-start" });
  }

  /** A word that rises and fades. */
  private note(text: string, x: number, y: number, color: string): void {
    const note = this.screen.find("note", Text);
    Object.assign(note, { text, x, y, color, alpha: 1 });
    this.tween(note, { y: y - 30, alpha: 0 }, 0.9);
  }

  private turnTo(before: number): void {
    const { x } = this.round;
    if (x === before) return;
    this.walked += Math.abs(x - before);
    this.screen.find("hedgehog", Sprite).flipped = x < before;
  }

  /** Brings everything on the screen in line with the round. */
  private show(): void {
    const { round, stage } = this, { x, carried, home, clock, dizzy, falling } = round;
    this.screen.find("home", Text).text = `In the cart: ${home}`;
    this.screen.find("clock", Text).text = `${Math.ceil(clock)} s`;
    this.screen.find("clock", Text).color = clock < 10 ? "#a8331f" : "#22332a";
    this.screen.find("cart", Sprite).show(home > 0 ? "cart-full" : "cart");
    const canEmpty = stage === "playing" && carried > 0 && atCart(round);
    this.screen.find("empty", Text).visible = canEmpty;
    // On a phone, the button for it is pale as long as it's no use.
    this.world.touch.useful("empty", canEmpty);

    const step = Math.floor(this.walked / 22) % 2 === 0 ? "hedgehog-run-1" : "hedgehog-run-2";
    this.screen.find("hedgehog", Sprite).show(stage === "over" ? "hedgehog-happy" : dizzy > 0 ? "hedgehog-hit" : this.walked > 0 ? step : "hedgehog-stand");
    this.screen.find("hedgehog").x = x;
    this.screen.find("basket").x = x;
    this.screen.find("basket").visible = stage !== "over";
    this.screen.find("basket/carried", Text).text = `${carried}`;
    for (let index = 0; index < 8; index++) this.screen.find(`basket/apple${index + 1}`).visible = index < carried;

    for (let index = 0; index < 14; index++) {
      const picture = this.screen.find(`falling${index + 1}`, Sprite), one = falling[index];
      picture.visible = one !== undefined;
      if (!one) continue;
      picture.show(one.kind === "cone" ? "pine-cone" : "apple");
      picture.x = one.x + (one.shakes > 0 ? 3 * Math.sin(45 * this.world.time) : 0);
      picture.y = one.y;
    }

    const card = cardOf(stage, round, this.best);
    this.screen.find("card").visible = card !== undefined;
    this.screen.find("pause", Button).visible = stage === "playing" && next(stage, "go") === "paused";
    if (!card) return;
    this.screen.find("card/title", Text).text = card.title;
    this.screen.find("card/text", Text).text = card.text;
    this.screen.find("card/go", Button).text = card.button;
  }
}
