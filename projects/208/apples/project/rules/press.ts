import { type Action, type Round } from "../game/round";

/** What happens in the moment when a key goes down. */
export function press(round: Round, action: Action): Round {
  if (action === "left") return { ...round, x: round.x - 25 };
  if (action === "right") return { ...round, x: round.x + 25 };
  return round;
}
