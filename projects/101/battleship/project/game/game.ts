// Shows both seas, and lets you and the enemy take turns. The rules are in the folder sea.

import { type AnyNode, Button, Grid, type Node, Script, Sprite, type Square, Text } from "@lasse-engine/world";
import { Fleet, type Answer } from "../sea/fleet";
import { Ship } from "../sea/ship";
import { showCard } from "./card";
import { Effects } from "./effects";
import { Enemy } from "./enemy";
import { allSquares, kinds, nameOf, placeShips, squaresOf, type Place } from "./places";

interface Side { sea: Node; places: Place[]; fleet: Fleet; shots: Set<string>; nodes: Map<string, AnyNode> }

const fleetOf = (places: readonly Place[]): Fleet => new Fleet(places.map((place) => new Ship(place.name, squaresOf(place).map(nameOf))));

export class Game extends Script {
  private stage: "title" | "you" | "busy" | "over" = "title";
  private readonly sides: { you?: Side; enemy?: Side } = {};
  private readonly effects = new Effects(this);
  private enemy!: Enemy;
  private shake = 0;
  private shots = 0;
  /** Whether you aim with the keys now, or with a mouse or a finger. */
  private byKeys = false;

  override ready(): void {
    const { grid } = this;
    grid.on("point", () => (this.byKeys = false));
    this.world.keys.on("press", (key) => {
      if (key !== "use") this.byKeys = true;
      else if (this.screen.find("card").visible) this.begin();
    });
    grid.on("choose", (square) => void (this.stage === "you" && this.shoot(square)));
    grid.on("tap", () => void (this.stage === "you" && this.say("You've already shot there.", "#ffd28a")));
    this.screen.find("card/go", Button).on("tap", () => this.begin());
    this.screen.find("card/move", Button).on("tap", () => this.prepare());
    this.prepare();
  }

  override update(dt: number): void {
    const { screen, grid } = this, { time } = this.world;
    this.shake = Math.max(0, this.shake - dt);
    Object.assign(screen, { x: -240 + (this.shake > 0 ? 9 * this.shake * Math.sin(time * 71) : 0), y: -360 + (this.shake > 0 ? 9 * this.shake * Math.sin(time * 83) : 0) });
    screen.find("sweep").turn = time * 50;

    const aim = screen.find("aim"), square = this.stage === "you" ? (this.byKeys ? grid.chosen : grid.pointed) : undefined;
    if (this.stage !== "busy") aim.visible = square !== undefined && grid.canChoose(square);
    if (square && aim.visible) Object.assign(aim, this.placeOn(grid, square), { scale: 1 + 0.05 * Math.sin(time * 6) });
    for (const fire of [...screen.find("theirs/marks").children, ...screen.find("mine/marks").children]) if (fire.find("picture", Sprite).sheet === "fire") fire.find("picture", Sprite).show("fire", Math.floor(time * 9 + fire.x) % 4);
    this.effects.update(dt);
  }

  private get screen(): Node { return this.node.find("screen"); }
  private get grid(): Grid { return this.screen.find("theirs/grid", Grid); }

  /** New places for all ships, and the card with the goal. */
  private prepare(): void {
    const chance = () => this.world.random.next(), { screen } = this;
    for (const sea of ["theirs", "mine"]) for (const layer of ["ships", "marks"]) for (const node of [...screen.find(`${sea}/${layer}`).children]) node.remove();
    const mine = placeShips(chance), theirs = placeShips(chance);
    this.sides.you = { sea: screen.find("mine"), places: mine, fleet: fleetOf(mine), shots: new Set(), nodes: new Map() };
    this.sides.enemy = { sea: screen.find("theirs"), places: theirs, fleet: fleetOf(theirs), shots: new Set(), nodes: new Map() };
    this.enemy = new Enemy(chance);
    this.shots = 0;
    for (const place of mine) this.addShip(this.sides.you, place);
    for (const { name } of kinds) Object.assign(screen.find(`list/${name}`), { alpha: 1 }), (screen.find(`list/${name}/cross`).visible = false);
    showCard(this, this.screen.find("card"), "Battleship", "Sink all 4 enemy ships before the enemy sinks yours.\n\nYou and the enemy take turns. Each turn is 1 shot. You can't see the enemy's ships, but you hear whether you hit.", "Start", true);
    this.say("Your ships are in the small sea below.", "#a9d8e6");
    this.stage = "title";
  }

  private begin(): void {
    if (this.stage === "over") return this.prepare();
    this.screen.find("card").visible = false;
    this.world.sound.play("ping");
    this.yourTurn();
  }

  private yourTurn(): void {
    const { shots } = this.sides.enemy!;
    this.stage = "you";
    this.grid.keys = true;
    this.grid.choices = allSquares.filter((square) => !shots.has(nameOf(square)));
    if (this.grid.choices.length === 0) return this.end(undefined);
    this.say("Your turn: choose a square.", "#ffffff");
  }

  private shoot(square: Square): void {
    this.stage = "busy";
    this.grid.keys = false;
    this.shots++;
    Object.assign(this.screen.find("aim"), this.placeOn(this.grid, square), { visible: true });
    this.say(`You shoot at ${nameOf(square)}.`, "#ffffff");
    this.fire(this.sides.enemy!, square, (answer) => {
      this.screen.find("aim").visible = false;
      if (answer === "sunk") {
        const sunk = this.shipAt(this.sides.enemy!, square), row = sunk && this.screen.find(`list/${sunk.name}`);
        if (row) Object.assign(row, { alpha: 0.55 }).find("cross").visible = true;
        if (sunk && !this.sides.enemy!.nodes.has(sunk.name)) this.addShip(this.sides.enemy!, sunk);
        this.say(`You sank the ${sunk?.name ?? "water"}!`, "#ffd28a");
      } else this.say(answer === "hit" ? `Hit at ${nameOf(square)}!` : `Miss at ${nameOf(square)}.`, answer === "hit" ? "#ffb060" : "#a9d8e6");
      if (this.sides.enemy!.fleet.isSunk()) this.after(1.4, () => this.end(true));
      else this.after(answer === "miss" ? 0.8 : 1.3, () => this.enemyShoots());
    });
  }

  private enemyShoots(): void {
    const square = this.enemy.choose();
    this.say(`The enemy shoots at ${nameOf(square)}.`, "#ff9a8c");
    this.fire(this.sides.you!, square, (answer) => {
      this.enemy.hear(square, answer);
      if (answer === "sunk") this.say(`The enemy sank ${this.yourShipAt(square)}!`, "#ff8070");
      else this.say(answer === "hit" ? `The enemy hit ${this.yourShipAt(square)}!` : "The enemy missed.", answer === "hit" ? "#ff8070" : "#a9d8e6");
      if (this.sides.you!.fleet.isSunk()) this.after(1.4, () => this.end(false));
      else this.after(answer === "miss" ? 0.7 : 1.2, () => this.yourTurn());
    });
  }

  /** The shell needs a moment. Then there's water or fire, and the answer. */
  private fire(at: Side, square: Square, then: (answer: Answer) => void): void {
    const grid = at.sea.find("grid", Grid), { x, y } = grid.placeOf(square), small = at === this.sides.you, size = grid.side / 96;
    this.world.sound.play("shot", { volume: small ? 0.45 : 0.8 });
    const shell = this.world.add("game/mark", at.sea.find("effects"));
    shell.find("picture", Sprite).show("shell");
    Object.assign(shell, { x: x - (small ? 60 : -40), y: small ? y - 190 : y + 330, scale: size * 1.5, turn: small ? 162 : -7 });
    this.tween(shell, { x, y, scale: size * 0.5 }, 0.55);
    this.after(0.55, () => {
      shell.remove();
      const answer = at.fleet.shoot(nameOf(square)), hit = answer !== "miss";
      at.shots.add(nameOf(square));
      this.effects.add(at.sea, hit ? "blast" : "splash", { x, y }, 0, size * (hit ? 2 : 1.5));
      const mark = this.world.add("game/mark", at.sea.find("marks"));
      mark.find("picture", Sprite).show(hit ? "fire" : "miss");
      Object.assign(mark, { x, y, scale: size * (hit ? 0.85 : 0.8), alpha: 0 });
      this.tween(mark, { alpha: 1 }, 0.35);
      this.world.sound.play(hit ? "blast" : "splash", { volume: small ? 0.6 : 0.9 });
      if (hit) this.shake = small ? 0.55 : 0.4;
      const ship = this.shipAt(at, square);
      if (answer === "sunk" && ship) this.sink(at, ship);
      then(answer);
    });
  }

  private sink(at: Side, place: Place): void {
    const grid = at.sea.find("grid", Grid);
    squaresOf(place).forEach((square, index) => this.effects.add(at.sea, "blast", grid.placeOf(square), 0.15 + index * 0.13, (grid.side / 96) * 1.8));
    this.shake = 0.9;
    this.after(0.25, () => this.world.sound.play("sink"));
    if (at === this.sides.you) at.nodes.get(place.name)!.find("picture", Sprite).tint = "#6a4a48";
  }

  private addShip(at: Side, place: Place): void {
    const grid = at.sea.find("grid", Grid), squares = squaresOf(place), first = grid.placeOf(squares[0]!), last = grid.placeOf(squares.at(-1)!);
    const node = this.world.add("game/mark", at.sea.find("ships"));
    at.nodes.set(place.name, node);
    Object.assign(node, { x: (first.x + last.x) / 2, y: (first.y + last.y) / 2, scale: grid.side / 96, turn: place.across ? 0 : 90 });
    node.find("picture", Sprite).show(place.name);
    if (at === this.sides.you) return;
    node.find("picture", Sprite).tint = "#8a6a64";
    node.alpha = 0;
    this.tween(node, { alpha: 1 }, 0.8);
  }

  /** The place of the ship on this square. There's none if Fleet gives a wrong answer. */
  private shipAt(side: Side, square: Square): Place | undefined {
    return side.places.find((place) => squaresOf(place).some((one) => nameOf(one) === nameOf(square)));
  }

  private yourShipAt(square: Square): string {
    const ship = this.shipAt(this.sides.you!, square);
    return ship ? `your ${ship.name}` : "the water";
  }

  private placeOn(grid: Grid, square: Square): { x: number; y: number } {
    const { x, y } = grid.placeOf(square), sea = this.screen.find("theirs");
    return { x: sea.x + x, y: sea.y + y };
  }

  /** `won` is undefined if every square was shot at, and nobody has won. That happens while the rules aren't finished. */
  private end(won: boolean | undefined): void {
    this.stage = "over";
    this.report("finished", { won: won === true, shots: this.shots });
    if (won === undefined) return showCard(this, this.screen.find("card"), "No square is left", "You've shot at every square, and nobody has won.", "Play again", false);
    this.world.sound.play(won ? "won" : "lost");
    // The enemy's ships that are left come out of the dark.
    if (!won) for (const place of this.sides.enemy!.places) if (!this.sides.enemy!.nodes.has(place.name)) this.addShip(this.sides.enemy!, place);
    this.say(won ? "The sea is yours." : "Your fleet is lost.", won ? "#ffd28a" : "#ff8070");
    this.after(won ? 0.6 : 2.4, () => showCard(this, this.screen.find("card"), won ? "You win!" : "You lose!", won ? `You sank the enemy's 4 ships with ${this.shots} shots.` : "The enemy sank your 4 ships first.", "Play again", false));
  }

  private say(text: string, color: string): void { Object.assign(this.screen.find("says", Text), { text, color }); }
}
