// The other design: the bag is only an array, and everyone uses it directly.
// The game doesn't use this file. It's here to compare.
import type { Item } from "./items";

export interface OpenBag {
  items: Item[];
}

/** For the shop. Says whether there was room. */
export function buy(bag: OpenBag, item: Item): boolean {
  if (bag.items.length >= 2) {
    return false;
  }
  bag.items.push(item);
  return true;
}

/** For the end of a fight. */
export function findHoney(bag: OpenBag): string {
  if (bag.items.length < 2) {
    bag.items.push("Honey");
    return "The Fox finds honey.";
  }
  return "There's no room for the honey.";
}

/** For the picture. */
export function labelOf(bag: OpenBag): string {
  return `Bag: ${bag.items.length} of 2 places`;
}
