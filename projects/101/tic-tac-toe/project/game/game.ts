// Shows the table, and hears which square you choose. The rules are in the folder rules.

import { type AnyNode, Button, Grid, type Node, Script, Sprite, type Square, Text } from "@lasse-engine/world";
import { isFree, type Board, type Mark } from "../rules/board";
import { isOver, play, type Turn } from "../rules/turn";
import { winner, winningLine } from "../rules/winning";
import { choose } from "./innkeeper";

const squareOf = (number: number): Square => [number % 3, Math.floor(number / 3)];
const empty = (): Board => [null, null, null, null, null, null, null, null, null];

export class Game extends Script {
  private stage: "menu" | "playing" | "thinking" | "over" = "menu";
  private friend = false;
  private turn: Turn = { board: empty(), next: "X" };
  /** The turns before this one. They're still the same, because each turn has a board of its own. */
  private past: Turn[] = [];
  private first: Mark = "X";
  private readonly score = { X: 0, O: 0 };
  private byKeys = false;
  private stop: (() => void) | undefined;

  override ready(): void {
    const { grid, screen } = this;
    grid.on("choose", ([column, row]) => this.put(row * 3 + column));
    grid.on("point", () => (this.byKeys = false));
    this.world.keys.on("press", (key) => {
      if (key !== "use") this.byKeys = true;
      else if (this.stage === "menu") this.open(false);
      else if (this.stage === "over") this.begin();
    });
    screen.find("menu/innkeeper", Button).on("tap", () => this.open(false));
    screen.find("menu/friend", Button).on("tap", () => this.open(true));
    screen.find("again", Button).on("tap", () => this.begin());
    screen.find("back", Button).on("tap", () => this.takeBack());
    screen.find("leave", Button).on("tap", () => this.leave());
    this.leave();
  }

  override update(): void {
    const { screen, grid } = this, { time } = this.world;
    // Candles never burn evenly. Only the flame moves: if the whole picture flickered, it would be hard to look at.
    screen.find("flame").scale = 0.5 + 0.03 * Math.sin(time * 5.1) * Math.sin(time * 2.3);
    const ghost = screen.find("ghost", Sprite), square = this.stage === "playing" ? (this.byKeys ? grid.chosen : grid.pointed) : undefined;
    ghost.visible = square !== undefined && grid.canChoose(square);
    if (square && ghost.visible) Object.assign(ghost, this.placeOf(square)).show(this.turn.next === "X" ? "x" : "o");
  }

  private get screen(): Node { return this.node.find("screen"); }
  private get grid(): Grid { return this.screen.find("grid", Grid); }

  private open(friend: boolean): void {
    this.friend = friend;
    Object.assign(this.score, { X: 0, O: 0 });
    this.first = "X";
    this.screen.find("menu").visible = false;
    for (const name of ["back", "leave", "left", "right"]) this.screen.find(name).visible = true;
    this.screen.find("left/name", Text).text = friend ? "Iron" : "You";
    this.screen.find("right/name", Text).text = friend ? "Brass" : "Innkeeper";
    this.begin();
  }

  private leave(): void {
    this.stop?.();
    this.stage = "menu";
    this.emptyTable();
    this.grid.keys = false;
    this.screen.find("menu").visible = true;
    for (const name of ["back", "leave", "left", "right", "again"]) this.screen.find(name).visible = false;
    this.say("An old inn, late at night");
  }

  private emptyTable(): void {
    for (const node of [...this.screen.find("marks").children]) node.remove();
    this.turn = { board: empty(), next: this.first };
    this.past = [];
  }

  private begin(): void {
    this.emptyTable();
    this.screen.find("again").visible = false;
    this.screen.find("back").visible = true;
    this.showScore();
    this.next();
  }

  /** What comes after a turn: the end, the innkeeper, or you. */
  private next(): void {
    const { board, next } = this.turn;
    if (isOver(board)) return this.end();
    const waits = !this.friend && next === "O";
    this.stage = waits ? "thinking" : "playing";
    this.grid.keys = !waits;
    this.grid.choices = waits ? [] : board.flatMap((_, square) => (isFree(board, square) ? [squareOf(square)] : []));
    this.screen.find("back", Button).enabled = !waits && this.past.length > 0;
    this.say(waits ? "The innkeeper is thinking." : this.friend ? `${next === "X" ? "Iron" : "Brass"} is next: choose a square.` : "Your turn: choose a square.");
    for (const [side, mark] of [["left", "X"], ["right", "O"]] as const) this.screen.find(side).alpha = mark === next ? 1 : 0.5;
    if (!waits) return;
    this.stop = this.after(0.9, () => {
      const square = choose(board, "O", () => this.world.random.next());
      this.stage = "playing";
      if (square !== undefined) this.put(square);
    });
  }

  private put(square: number): void {
    if (this.stage !== "playing") return;
    const before = this.turn;
    this.turn = play(before, square);
    if (this.turn === before) return this.say("Nothing has changed.");
    this.past.push(before);
    this.stage = "thinking";
    this.grid.choices = [];
    this.showMarks(square);
    this.stop = this.after(0.2, () => this.next());
  }

  /** Against the innkeeper, it goes back to your last turn. */
  private takeBack(): void {
    if (this.stage !== "playing") return;
    let turn = this.past.pop();
    if (!this.friend && turn?.next === "O") turn = this.past.pop() ?? turn;
    if (!turn) return;
    this.turn = turn;
    this.world.sound.play("lift");
    this.showMarks();
    this.next();
  }

  /** Brings the pieces in line with the board. The newest one falls onto it. */
  private showMarks(newest?: number): void {
    const layer = this.screen.find("marks");
    for (const node of [...layer.children]) node.remove();
    this.turn.board.forEach((mark, square) => {
      if (mark === null) return;
      const node = this.world.add("game/piece", layer), { x, y } = this.placeOf(squareOf(square));
      node.find("picture", Sprite).show(mark === "X" ? "x" : "o");
      Object.assign(node, { x, y, turn: ((square * 37) % 11) - 5 });
      if (square !== newest) return;
      Object.assign(node, { scale: 1.7, alpha: 0.2 });
      this.tween(node, { scale: 1, alpha: 1 }, 0.16);
      this.after(0.15, () => this.world.sound.play(mark === "X" ? "iron" : "brass"));
    });
  }

  private end(): void {
    const { board } = this.turn, line = winningLine(board), won = winner(board), marks = this.screen.find("marks").children;
    this.stage = "over";
    this.grid.keys = false;
    this.screen.find("back", Button).enabled = false;
    if (won) this.score[won]++;
    this.report("finished", { won });
    this.showScore();
    for (const side of ["left", "right"]) this.screen.find(side).alpha = won === null || (side === "left") === (won === "X") ? 1 : 0.5;
    // The pieces of the line begin to glow, one after another. The others go back into the dark.
    const order = board.flatMap((mark, square) => (mark === null ? [] : [square]));
    marks.forEach((node: AnyNode, index) => {
      const at = line?.indexOf(order[index]!) ?? -1;
      if (at < 0) return void this.tween(node, { alpha: 0.45 }, 0.5);
      this.after(0.12 + at * 0.2, () => {
        node.find("glow").visible = true;
        this.tween(node, { scale: 1.1 }, 0.15);
        this.world.sound.play(`win-${at + 1}`);
      });
    });
    if (!won) this.world.sound.play("draw");
    this.say(!won ? "Nobody wins this one." : this.friend ? `${won === "X" ? "Iron" : "Brass"} wins!` : won === "X" ? "You win!" : "The innkeeper wins!");
    this.first = this.first === "X" ? "O" : "X";
    this.after(0.9, () => {
      if (this.stage !== "over") return;
      this.screen.find("back").visible = false;
      this.screen.find("again").visible = true;
    });
  }

  private showScore(): void {
    this.screen.find("left/score", Text).text = String(this.score.X);
    this.screen.find("right/score", Text).text = String(this.score.O);
  }

  private placeOf(square: Square): { x: number; y: number } {
    const { x, y } = this.grid.placeOf(square);
    return { x: this.grid.x + x, y: this.grid.y + y };
  }

  private say(text: string): void { this.screen.find("says", Text).text = text; }
}
