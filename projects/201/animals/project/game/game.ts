// Shows the board and hears what the player chooses. The rules are in turn.ts.

import { Arrow, Button, Grid, Script, Sprite, Text } from "@lasse-engine/world";
import { animals } from "../animals/all";
import { sameSquare, type Animal, type Board, type Square } from "./board";
import { newBoard } from "./new-board";
import { previewsOf } from "./preview";
import { choicesOf, takeTurn, type Turn } from "./turn";

const areas = [{ fill: "#3f78c440", edge: "#2c5f9e" }, { fill: "#8a5fb040", edge: "#6b4391" }, { fill: "#f2c53d66", edge: "#8a6200" }, { fill: "#2f8f8f40", edge: "#1f6666" }];
const places = ["animal1", "animal2", "animal3", "animal4"];
const ways: Record<string, Square> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1], use: [0, 0] };

export class Game extends Script {
  private turn!: Turn;
  private past: Turn[] = [];

  override ready(): void {
    this.grid.on("choose", (square) => this.choose(square));
    this.grid.on("point", (square) => this.showArrows(square));
    this.node.find("wait", Button).on("tap", () => this.choose(this.turn.board.fox));
    this.node.find("back", Button).on("tap", () => this.takeBack());
    this.node.find("new", Button).on("tap", () => this.begin());
    this.takeKeys("fox", (key) => this.press(key));
    this.begin();
  }

  private get grid(): Grid {
    return this.node.find("board", Grid);
  }

  private begin(): void {
    this.past = [];
    this.turn = { board: newBoard(animals), result: "playing" };
    const { board } = this.turn;
    this.grid.put(this.grid.find("home"), board.home);
    board.rocks.forEach((rock, index) => this.grid.put(this.grid.find(`rock${index + 1}`), rock));
    places.forEach((place, index) => {
      const kind = animals[index], row = this.node.find(`row${index + 1}`);
      this.grid.find(place).visible = kind !== undefined;
      row.visible = kind !== undefined;
      if (!kind) return;
      row.find("rule", Text).text = `${kind.name[0]!.toUpperCase()}${kind.name.slice(1)}: ${kind.rule}`;
      if (kind.movement.area) row.find("rule", Text).color = areas[index]!.edge;
    });
    this.show(0);
  }

  private press(key: string): void {
    const way = ways[key];
    if (!way) return;
    const [x, y] = this.turn.board.fox;
    const square: Square = [x + way[0], y + way[1]];
    if (this.grid.choices.some((choice) => sameSquare(choice, square))) this.choose(square);
  }

  private choose(square: Square): void {
    if (this.turn.result !== "playing") return;
    this.past.push(this.turn);
    this.turn = takeTurn(this.turn.board, square);
    this.show(0.2);
    if (this.turn.result !== "playing") this.report("finished", { result: this.turn.result, steps: this.past.length });
  }

  private takeBack(): void {
    const before = this.past.pop();
    if (!before) return;
    this.turn = before;
    this.show(0.1);
  }

  /** Brings everything on the screen in line with the board. */
  private show(seconds: number): void {
    const { board, result, by } = this.turn;
    this.grid.move(this.grid.find("fox"), board.fox, { seconds });
    board.animals.forEach((animal, index) => {
      this.grid.move(this.grid.find(places[index]!), animal.square, { seconds: seconds * 1.5 });
      const row = this.node.find(`row${index + 1}`);
      for (const node of [this.grid.find(places[index]!), row]) node.find("picture", Sprite).show(this.pictureOf(animal));
      row.find("next", Text).text = isAsleep(animal) ? "asleep" : animal.movement.goesNow ? "moves after you" : "waits this turn";
    });
    this.grid.find("fox/picture", Sprite).show(result === "playing" ? "fox" : `fox-${result}`);
    this.grid.find("home", Sprite).show(result === "home" ? "home-lit" : "home");
    // Makes room, so that the fox doesn't hide the animal that caught it, or its home.
    this.grid.find("fox/picture").x = result === "playing" ? 0 : -19;
    board.animals.forEach(({ name }, index) => (this.grid.find(`${places[index]}/picture`).x = result === "caught" && name === by ? 19 : 0));

    this.showMarks(board);
    this.showArrows(undefined);
    this.node.find("title", Text).text = result === "home" ? `Home in ${this.past.length} steps!` : result === "caught" ? `The ${by} caught you!` : "You're the fox. Get home!";
    this.node.find("hint", Text).text = result === "home" ? "Try a new board." : result === "caught" ? "Undo the step, and try another way." : "Tap a green dot. Don't let an animal land on you!";
    this.node.find("wait", Button).enabled = result === "playing";
    this.node.find("back", Button).enabled = this.past.length > 0;
  }

  /** An animal can have more pictures: for when it's asleep, for when it waits, and a second one that it has in every other turn. */
  private pictureOf(animal: Animal): string {
    const more = isAsleep(animal) ? "asleep" : !animal.movement.goesNow ? "waits" : this.past.length % 2 === 1 ? "2" : "";
    const picture = `${animal.name}-${more}`;
    return this.world.sheets.includes(picture) ? picture : animal.name;
  }

  /** Marks the areas of the animals, and what each choice would lead to. */
  private showMarks(board: Board): void {
    const playing = this.turn.result === "playing";
    this.grid.unmark();
    board.animals.forEach(({ square, movement }, index) => this.grid.mark(`area${index}`, movement.area?.(square, board) ?? [], { ...areas[index]!, around: true }));
    // Nobody steps on an animal by choice, so those squares can't be chosen.
    const previews = playing ? previewsOf(board).filter(({ square }) => !board.animals.some((animal) => sameSquare(animal.square, square))) : [];
    const here = previews.find(({ square }) => sameSquare(square, board.fox));
    const steps = previews.filter((preview) => preview !== here);
    const safe = steps.filter(({ caughtBy, wakes }) => !caughtBy && wakes.length === 0);
    const waking = steps.filter(({ caughtBy, wakes }) => !caughtBy && wakes.length > 0);
    this.grid.mark("safe", safe.map(({ square }) => square), { picture: "step" });
    this.grid.mark("wakes", waking.map(({ square }) => square), { picture: "step", text: "wakes it", color: "#3a2400" });
    this.grid.mark("danger", steps.filter(({ caughtBy }) => caughtBy).map(({ square }) => square), { fill: "#f6c9c0", edge: "#c8452f", picture: "danger", text: "danger", color: "#8f2413" });
    const wait = this.node.find("wait", Button);
    wait.text = here?.caughtBy ? "Wait: danger" : "Wait a turn";
    wait.background = here?.caughtBy ? "#a8331f" : "#2f6b47";
    this.grid.choices = previews.map(({ square }) => square);
  }

  /** Arrows to where the animals go. When that depends on the fox, there is one for each way, until a mouse points at a choice. */
  private showArrows(choice: Square | undefined): void {
    const { board, result } = this.turn;
    const pointed = choice && this.grid.canChoose(choice) ? [choice] : choicesOf(board);
    places.forEach((place, index) => {
      const animal = result === "playing" ? board.animals[index] : undefined;
      const goals: Square[] = [];
      for (const fox of animal ? pointed : []) {
        const goal = animal!.movement.next(animal!.square, { ...board, fox }).square;
        if (!sameSquare(goal, animal!.square) && !goals.some((other) => sameSquare(other, goal))) goals.push(goal);
      }
      for (const number of [1, 2, 3]) {
        const arrow = this.grid.find(`${place}arrow${number}`, Arrow), goal = goals[number - 1];
        arrow.visible = goal !== undefined;
        if (!animal || !goal) continue;
        arrow.color = goals.length > 1 ? "#c8452f80" : "#c8452f";
        arrow.from = this.grid.placeOf(animal.square);
        arrow.to = this.grid.placeOf(goal);
      }
    });
  }
}

const isAsleep = (animal: Animal): boolean => animal.movement.state === "asleep";
