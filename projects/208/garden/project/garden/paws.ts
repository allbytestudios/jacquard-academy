import { Script, Sprite } from "@lasse-engine/world";
import { cellAt } from "../life/poses";
import { passed } from "../life/sounds";
import { cat } from "../game/movements";

/** The cat runs on the spot, slowly enough to see and hear when its paws come down. */
export class Paws extends Script {
  /** When the sound comes, in seconds after the movement began. */
  moment = 0;
  /** 1 is as fast as in the game. */
  speed = 0.2;
  private seconds = 0;

  override update(dt: number): void {
    const { cells, perSecond } = cat.hunt, before = this.seconds;
    this.seconds += dt * this.speed;
    this.node.find("cat", Sprite).show("cat", cellAt(cells, this.seconds, perSecond));
    if (passed(before, this.seconds, this.moment * this.speed, cells.length / perSecond)) this.world.sound.play("paw", { volume: 2.5 });
  }
}
