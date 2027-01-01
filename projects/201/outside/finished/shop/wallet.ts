/** The gold of the fox. */
export class Wallet {
  // Always true: gold >= 0
  private gold: number;

  constructor(gold: number) {
    this.gold = gold;
  }

  earn(amount: number): void {
    this.gold = this.gold + amount;
  }

  /** Pays, if there's enough gold. Says whether that worked. */
  pay(price: number): boolean {
    if (price > this.gold) {
      return false;
    }
    this.gold = this.gold - price;
    return true;
  }

  current(): number {
    return this.gold;
  }
}
