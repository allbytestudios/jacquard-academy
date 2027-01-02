import type { Round } from "../game/round";

export type Stage = "title" | "playing" | "paused" | "over";

/** The player pressed Enter or the button, or the clock has come to 0. */
export type Happened = "go" | "time is up";

/** What the card in the middle of the screen says. */
export interface Card {
  title: string;
  text: string;
  button: string;
}

/** Where the game begins. */
export const first: Stage = "playing";

/** The stage that comes after this one. */
export function next(stage: Stage, happened: Happened): Stage {
  return stage;
}

/** The card for this stage. While someone is playing, there is none. */
export function cardOf(stage: Stage, round: Round, best: number): Card | undefined {
  return undefined;
}
