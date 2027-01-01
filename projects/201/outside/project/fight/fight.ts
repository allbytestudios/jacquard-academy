import { Bar, Button, Script, Sprite, Text } from "@lasse-engine/world";
import { enemies, fox } from "../creatures/creatures";
import { Mood } from "../creatures/mood";
import { Bag } from "../shop/bag";
import { priceOf, type Item } from "../shop/items";
import { GoldCalculator } from "./gold-calculator";
import { playRound, winnerOf, type Creature, type Fight } from "./rules";

/** Shows a battle, and does what the buttons say. */
export class Battle extends Script {
  private enemy = enemies[0]!;
  private fight!: Fight;
  private mood = new Mood();
  private bag = new Bag();
  private gold = 10;

  override ready(): void {
    this.node.find("attack", Button).on("tap", () => this.attack());
    this.node.find("next", Button).on("tap", () => this.nextEnemy());
    this.node.find("buyPotion", Button).on("tap", () => this.buy("Potion"));
    this.node.find("buyHoney", Button).on("tap", () => this.buy("Honey"));
    this.node.find("drink", Button).on("tap", () => this.drink());
    this.node.find("give", Button).on("tap", () => this.giveHoney());
    this.begin();
  }

  private begin(): void {
    this.fight = { round: 1, fox: { ...fox }, enemy: { ...this.enemy } };
    this.mood = new Mood();
    this.node.find("enemyPicture", Sprite).show(this.enemy.name.toLowerCase());
    this.say(`The ${this.enemy.name} appears!`);
    this.show();
  }

  private attack(): void {
    if (this.isOver()) {
      this.begin();
      return;
    }
    const strength = this.mood.strengthOf(this.enemy.strength);
    this.fight = playRound({ ...this.fight, enemy: { ...this.fight.enemy, strength } });
    this.mood.happens("round");
    this.say(`Fox ${this.fight.fox.health}, ${this.enemy.name} ${this.fight.enemy.health}`);

    const winner = winnerOf(this.fight);
    if (winner !== undefined) {
      this.finish(winner);
    }
    this.show();
  }

  /** Everything that happens at the end of a fight. */
  private finish(winner: string): void {
    this.say(`The ${winner} has won!`);
    if (winner === fox.name) {
      const gold = new GoldCalculator(this.enemy).calculate();
      this.gold = this.gold + gold;
      const honey = this.bag.put("Honey") ? "and finds honey" : "and has no room for the honey";
      this.say(`The Fox wins ${gold} gold, ${honey}.`);
    }
  }

  private buy(item: Item): void {
    if (!this.bag.hasRoomFor(item)) {
      this.say("The bag is full.");
    } else {
      this.gold = this.gold - priceOf(item);
      this.bag.put(item);
      this.say(`The Fox buys: ${item}`);
    }
    this.show();
  }

  private drink(): void {
    if (this.isOver()) return;
    if (this.bag.take("Potion")) {
      const health = Math.min(fox.health, this.fight.fox.health + 5);
      this.fight = { ...this.fight, fox: { ...this.fight.fox, health } };
      this.say("The Fox drinks a potion.");
    } else {
      this.say("There's no potion in the bag.");
    }
    this.show();
  }

  private giveHoney(): void {
    if (this.isOver()) return;
    if (this.bag.take("Honey")) {
      this.mood.happens("honey");
      this.say(`The ${this.enemy.name} eats the honey.`);
    } else {
      this.say("There's no honey in the bag.");
    }
    this.show();
  }

  private nextEnemy(): void {
    this.enemy = enemies[(enemies.indexOf(this.enemy) + 1) % enemies.length]!;
    this.begin();
  }

  private isOver(): boolean {
    return winnerOf(this.fight) !== undefined;
  }

  /** Shows a line in the picture, and keeps it in the list below. */
  private say(line: string): void {
    this.node.find("news", Text).text = line;
    console.log(line);
  }

  private show(): void {
    this.showCreature("fox", this.fight.fox, fox);
    this.showCreature("enemy", this.fight.enemy, this.enemy);
    this.node.find("mood", Text).text = this.mood.current();
    this.node.find("gold", Text).text = `Gold: ${this.gold}`;
    this.node.find("bag", Text).text = this.bag.label();
    this.node.find("attack", Button).text = this.isOver() ? "Fight again" : "Attack";
    this.node.find("drink", Button).text = `Drink potion (${this.bag.count("Potion")})`;
    this.node.find("give", Button).text = `Give honey (${this.bag.count("Honey")})`;
  }

  private showCreature(side: string, now: Creature, full: Creature): void {
    this.node.find(`${side}Name`, Text).text = now.name;
    this.node.find(`${side}Health`, Text).text = `${now.health} / ${full.health}`;
    const bar = this.node.find(`${side}Bar`, Bar);
    bar.most = full.health;
    bar.value = now.health;
  }
}
