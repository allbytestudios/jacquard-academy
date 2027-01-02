import { Ship } from "./ship";

/** What a player hears after a shot. */
export type Answer = "miss" | "hit" | "sunk";

/** All ships of one player. The other player can only shoot, and hears the answer. */
export class Fleet {
  private readonly ships: readonly Ship[];

  constructor(ships: readonly Ship[]) {
    this.ships = ships;
  }

  /** Shoots at a square, and answers what happened. */
  shoot(square: string): Answer {
    for (const ship of this.ships) {
      if (ship.isOn(square)) {
        ship.hit(square);
        return ship.isSunk() ? "sunk" : "hit";
      }
    }
    return "miss";
  }

  /** Whether all ships are sunk. */
  isSunk(): boolean {
    for (const ship of this.ships) {
      if (!ship.isSunk()) {
        return false;
      }
    }
    return true;
  }
}
