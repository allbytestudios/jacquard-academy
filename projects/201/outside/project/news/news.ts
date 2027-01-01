import type { Creature } from "../fight/rules";

/** What there is to know at the end of a fight. */
export interface Ending {
  winner: string;
  enemy: Creature;
}

export type Listener = (ending: Ending) => void;

/** Tells everyone who listens that a fight is over. */
export class News {
  private listeners: Listener[] = [];

  /** From now on, this function is called at the end of each fight. */
  listen(listener: Listener): void {
  }

  /** Calls everyone who listens. */
  tell(ending: Ending): void {
  }
}
