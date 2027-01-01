// What the shop sells.

export type Item = "Potion" | "Honey";

export const allItems: Item[] = ["Potion", "Honey"];

export function priceOf(item: Item): number {
  return item === "Potion" ? 8 : 5;
}
