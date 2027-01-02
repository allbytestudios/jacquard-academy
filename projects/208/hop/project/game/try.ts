// Small helpers for the tests.

import { longAgo, newRun, type Hare } from "./run";
import type { Thing } from "./way";

/** A hare on the ground, with some changes, such as `hareWith({ rising: 600 })`. */
export function hareWith(changes: Partial<Hare> = {}): Hare {
  return { ...newRun().hare, ...changes };
}

/** Does the same thing many times, each time with the result of the time before. */
export function again<Value>(times: number, value: Value, change: (value: Value) => Value): Value {
  for (let time = 0; time < times; time++) value = change(value);
  return value;
}

/** Every height that it has in this many updates, rounded. */
export function heightsOf(hare: Hare, updates: number, fly: (hare: Hare, seconds: number) => Hare): number[] {
  const heights: number[] = [];
  again(updates, hare, (now) => {
    const then = fly(now, 1 / 60);
    heights.push(Math.round(then.height));
    return then;
  });
  return heights;
}

/** A log that begins here. */
export function logAt(at: number): Thing {
  return { kind: "log", at, wide: 26, high: 0 };
}
