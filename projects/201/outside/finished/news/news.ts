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

  /** From now on, this function is called at the end of each fight. Gives back a function that ends it. */
  listen(listener: Listener): () => void {
    this.listeners = [...this.listeners, listener];
    return () => {
      this.listeners = this.listeners.filter((other) => other !== listener);
    };
  }

  /** Calls everyone who listens. */
  tell(ending: Ending): void {
    for (const listener of this.listeners) {
      listener(ending);
    }
  }
}
