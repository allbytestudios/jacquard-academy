import { Script, Sprite } from "@lasse-engine/world";

/** Lets a firefly glow and fade, once in 3 seconds. */
export class Glow extends Script {
  /** When it glows, in seconds from 0 to 3. Each firefly can have its own. */
  beat = 0;
  /** How large it is. In the game, it's 1. */
  size = 1;

  /** Whether it has found its mother. Then it glows warmly, and doesn't fade anymore. */
  found = false;

  override update(): void {
    this.node.scale = this.size;
    const part = ((this.world.time + this.beat) % 3) / 3;
    const glow = this.node.find("glow", Sprite);
    glow.alpha = this.found ? 0.6 : 0.35 + 0.65 * Math.max(0, Math.sin(part * 2 * Math.PI));
    glow.tint = this.found ? "#ffb45e" : "#ffffff";
    this.node.find("body", Sprite).show(Math.floor((this.world.time + this.beat) * 12) % 2 === 0 ? "firefly-1" : "firefly-2");
  }
}
