import { Bar, Button, Script, Sprite, Text } from "@lasse-engine/world";
import { enemies, fox } from "./creatures";
import { playRound, winnerOf, type Creature, type Fight } from "./rules";

/** Shows a battle, and plays a round when someone taps Attack. */
export class Battle extends Script {
  enemy = "bear";
  private fight!: Fight;

  override ready(): void {
    this.node.find("enemyPicture", Sprite).show(this.enemy);
    this.node.find("attack", Button).on("tap", () => this.attack());
    this.node.find("look", Button).on("tap", () => this.lookAhead());
    this.begin();
  }

  private begin(): void {
    this.fight = { round: 1, fox: { ...fox }, enemy: { ...enemies[this.enemy]! } };
    this.say(`The ${this.fight.enemy.name} appears!`);
    this.show();
  }

  private attack(): void {
    if (winnerOf(this.fight) !== undefined) {
      this.begin();
      return;
    }
    const round = this.fight.round;
    this.fight = playRound(this.fight);
    this.say(`Round ${round}: ${this.describe(this.fight)}`);

    const winner = winnerOf(this.fight);
    if (winner !== undefined) {
      this.say(`The ${winner} has won!`);
      this.report("finished", winner);
    }
    this.show();
  }

  /** Says what the next round would bring, without playing it. */
  private lookAhead(): void {
    this.say(`After an attack: ${this.describe(playRound(this.fight))}`);
    this.show();
  }

  private describe({ fox, enemy }: Fight): string {
    return `${fox.name} ${fox.health}, ${enemy.name} ${enemy.health}`;
  }

  /** Shows a line in the picture, and keeps it in the list below. */
  private say(line: string): void {
    this.node.find("news", Text).text = line;
    console.log(line);
  }

  private show(): void {
    const over = winnerOf(this.fight) !== undefined;
    this.showCreature("fox", this.fight.fox, fox);
    this.showCreature("enemy", this.fight.enemy, enemies[this.enemy]!);
    this.node.find("attack", Button).text = over ? "Fight again" : "Attack";
    this.node.find("look", Button).enabled = !over;
  }

  private showCreature(side: string, now: Creature, full: Creature): void {
    this.node.find(`${side}Name`, Text).text = now.name;
    this.node.find(`${side}Health`, Text).text = `${now.health} / ${full.health}`;
    const bar = this.node.find(`${side}Bar`, Bar);
    bar.most = full.health;
    bar.value = Math.max(0, now.health);
  }
}
