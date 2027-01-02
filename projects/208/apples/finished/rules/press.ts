import { atCart, type Action, type Round } from "../game/round";

/** What happens in the moment when a key goes down. */
export function press(round: Round, action: Action): Round {
  if (action === "empty" && atCart(round)) return { ...round, home: round.home + round.carried, carried: 0 };
  return round;
}
