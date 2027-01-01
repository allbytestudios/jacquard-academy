import { Bar, Button, Script, Sprite, Text } from "@lasse-engine/world";
import { enemyList, fox } from "./creatures";
import { levelOf } from "./levels";
import { luckyStrength } from "./luck";
import { Potion } from "./potion";
import { creatureNamed, readAll } from "./reading";
import { playRound, winnerOf, type Creature, type Fight } from "./rules";

/** Shows a battle, and plays a round when someone taps Attack. */
export class Battle extends Script {
  /** The name of the first enemy. */
  first = "Bear";
  private enemies: Creature[] = [];
  private enemy!: Creature;
  private fight!: Fight;
  private experience = 0;
  private potion = new Potion();

  override ready(): void {
    const { creatures, problems } = readAll(enemyList);
    this.enemies = creatures;
    for (const problem of problems) console.log(`Left out: ${problem}`);
    this.node.find("problems", Text).text = problems.length === 0 ? "" : `Lines left out: ${problems.length}`;

    this.enemy = creatureNamed(creatures, this.first);
    this.node.find("attack", Button).on("tap", () => this.attack());
    this.node.find("next", Button).on("tap", () => this.nextEnemy());
    this.node.find("potion", Button).on("tap", () => this.drink());
    this.begin();
  }

  private begin(): void {
    this.fight = { round: 1, fox: { ...fox }, enemy: { ...this.enemy } };
    this.node.find("enemyPicture", Sprite).show(this.enemy.name.toLowerCase());
    this.say(`The ${this.fight.enemy.name} appears!`);
    this.show();
  }

  private attack(): void {
    if (winnerOf(this.fight) !== undefined) {
      this.begin();
      return;
    }
    const round = this.fight.round;
    const { strength } = this.fight.fox;
    const thisTime = luckyStrength(strength);
    const after = playRound({ ...this.fight, fox: { ...this.fight.fox, strength: thisTime } });
    this.fight = { ...after, fox: { ...after.fox, strength } };
    this.say(`Round ${round}${thisTime > strength ? ", a lucky hit" : ""}: ${this.describe(this.fight)}`);

    const winner = winnerOf(this.fight);
    if (winner !== undefined) {
      if (winner === this.fight.fox.name) this.experience = this.experience + 10;
      this.say(`The ${winner} has won! Experience: ${this.experience}`);
      this.report("finished", winner);
    }
    this.show();
  }

  private drink(): void {
    if (winnerOf(this.fight) !== undefined) return;
    if (this.potion.drink()) {
      const health = Math.min(fox.health, this.fight.fox.health + 5);
      this.fight = { ...this.fight, fox: { ...this.fight.fox, health } };
      this.say("The Fox drinks the potion");
    } else {
      this.say("The potion isn't full yet");
    }
    this.show();
  }

  private nextEnemy(): void {
    this.enemy = this.enemies[(this.enemies.indexOf(this.enemy) + 1) % this.enemies.length]!;
    this.begin();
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
    this.showCreature("enemy", this.fight.enemy, this.enemy);
    this.node.find("foxLevel", Text).text = `Level ${levelOf(this.experience)}`;
    this.node.find("attack", Button).text = over ? "Fight again" : "Attack";
  }

  private showCreature(side: string, now: Creature, full: Creature): void {
    this.node.find(`${side}Name`, Text).text = now.name;
    this.node.find(`${side}Health`, Text).text = `${now.health} / ${full.health}`;
    const bar = this.node.find(`${side}Bar`, Bar);
    bar.most = full.health;
    bar.value = Math.max(0, now.health);
  }
}
