// Small helpers for the tests.

import { newRound, type Action, type Falling, type Keys, type Round } from "./round";

/** An apple that isn't shaking anymore. */
export function appleAt(y: number, changes: Partial<Falling> = {}): Falling {
  return { kind: "apple", x: 100, y, speed: 210, shakes: 0, ...changes };
}

/** A new round with some changes, such as `roundWith({ carried: 3 })`. */
export function roundWith(changes: Partial<Round>): Round {
  return { ...newRound(), ...changes };
}

/** Keys that are held down. */
export function holding(...actions: Action[]): Keys {
  return { isDown: (action) => actions.includes(action) };
}

/** Does the same thing many times, each time with the result of the time before. */
export function again<Value>(times: number, value: Value, change: (value: Value) => Value): Value {
  for (let time = 0; time < times; time++) value = change(value);
  return value;
}
