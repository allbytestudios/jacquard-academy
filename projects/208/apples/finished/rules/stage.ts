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
export const first: Stage = "title";

/** The stage that comes after this one. */
export function next(stage: Stage, happened: Happened): Stage {
  if (happened === "time is up") return stage === "playing" ? "over" : stage;
  return stage === "playing" ? "paused" : "playing";
}

/** The card for this stage. While someone is playing, there is none. */
export function cardOf(stage: Stage, round: Round, best: number): Card | undefined {
  switch (stage) {
    case "title":
      return { title: "Falling apples", text: "Catch them, and bring them to the cart!", button: "Start" };
    case "playing":
      return undefined;
    case "paused":
      return { title: "Paused", text: "The apples wait for you.", button: "Go on" };
    case "over": {
      const apples = round.home === 1 ? "1 apple" : `${round.home} apples`;
      return { title: `${apples} at home!`, text: round.home > best ? "That's your best round!" : `Your best: ${best}`, button: "Play again" };
    }
  }
}
