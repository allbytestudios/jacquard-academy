// Small helpers for the tests.

import type { Circle, Point } from "./night";

/** Chance that isn't random: it gives these numbers one after the other, and then begins again. */
export function chanceOf(...numbers: number[]): () => number {
  let next = 0;
  return () => numbers[next++ % numbers.length]!;
}

/** A place as text, with rounded numbers, such as "120,40". */
export function at({ x, y }: Point): string {
  return `${Math.round(x)},${Math.round(y)}`;
}

export function circle(x: number, y: number, r: number): Circle {
  return { x, y, r };
}

/** Does the same thing many times, each time with the result of the time before. */
export function again<Value>(times: number, value: Value, change: (value: Value) => Value): Value {
  for (let time = 0; time < times; time++) value = change(value);
  return value;
}
