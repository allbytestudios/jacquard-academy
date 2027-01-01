import { allItems, type Item } from "./items";

/** How many places a bag has. */
const most = 2;

/** How many places these things need. Up to three of the same kind share one. */
function placesFor(items: Item[]): number {
  let places = 0;
  for (const item of allItems) {
    const count = items.filter((other) => other === item).length;
    places = places + Math.ceil(count / 3);
  }
  return places;
}

/** What the fox carries. */
export class Bag {
  // Always true: the things in it never need more places than there are
  private items: Item[] = [];

  hasRoomFor(item: Item): boolean {
    return placesFor([...this.items, item]) <= most;
  }

  /** Puts something in, if there's room. Says whether that worked. */
  put(item: Item): boolean {
    if (!this.hasRoomFor(item)) {
      return false;
    }
    this.items.push(item);
    return true;
  }

  /** Takes one out, if there is one. Says whether that worked. */
  take(item: Item): boolean {
    const index = this.items.indexOf(item);
    if (index < 0) {
      return false;
    }
    this.items.splice(index, 1);
    return true;
  }

  count(item: Item): number {
    return this.items.filter((other) => other === item).length;
  }

  /** Everything in it, in the order in which it came in. */
  list(): Item[] {
    return [...this.items];
  }

  /** Such as "Bag: 1 of 2 places". */
  label(): string {
    return `Bag: ${placesFor(this.items)} of ${most} places`;
  }
}
