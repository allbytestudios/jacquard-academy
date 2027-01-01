// The other design: the bag is only an array, and everyone uses it directly.
// The game doesn't use this file. It's here to compare.
import { allItems, type Item } from "./items";

export interface OpenBag {
  items: Item[];
}

/** How many places these things need. Up to three of the same kind share one. */
function placesFor(items: Item[]): number {
  let places = 0;
  for (const item of allItems) {
    const count = items.filter((other) => other === item).length;
    places = places + Math.ceil(count / 3);
  }
  return places;
}

/** For the shop. Says whether there was room. */
export function buy(bag: OpenBag, item: Item): boolean {
  if (placesFor([...bag.items, item]) > 2) {
    return false;
  }
  bag.items.push(item);
  return true;
}

/** For the end of a fight. */
export function findHoney(bag: OpenBag): string {
  if (placesFor([...bag.items, "Honey"]) <= 2) {
    bag.items.push("Honey");
    return "The Fox finds honey.";
  }
  return "There's no room for the honey.";
}

/** For the picture. */
export function labelOf(bag: OpenBag): string {
  return `Bag: ${placesFor(bag.items)} of 2 places`;
}
