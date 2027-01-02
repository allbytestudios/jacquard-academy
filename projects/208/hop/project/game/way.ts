// What stands in the hare's way. All places are in pixels from the start, and the hare runs toward larger numbers.

export interface Thing {
  kind: "log" | "ditch" | "carrot" | "gold";
  /** Where it begins. For a carrot, that's its middle. */
  at: number;
  wide: number;
  /** How high above the ground a carrot hangs. */
  high: number;
}

export interface Way {
  things: readonly Thing[];
  /** Where the next piece begins. */
  nextAt: number;
}

const carrot = (at: number, high: number): Thing => ({ kind: "carrot", at, wide: 0, high });
const log = (at: number): Thing => ({ kind: "log", at, wide: 26, high: 0 });
const ditch = (at: number, wide: number): Thing => ({ kind: "ditch", at, wide, high: 0 });

/** The kinds of pieces. When the hare is faster, their parts are further apart, so that each of them can always be done. */
const pieces: readonly ((at: number, speed: number) => Thing[])[] = [
  (at, speed) => [carrot(at, 14), carrot(at + speed * 0.16, 14)],
  (at) => [log(at)],
  (at) => [log(at), carrot(at + 13, 108)],
  (at, speed) => [ditch(at, speed * 0.27)],
  // Whoever jumps for the golden one lands right in front of the log.
  (at, speed) => [{ kind: "gold", at, wide: 0, high: 112 }, log(at + speed * 0.5)],
  (at, speed) => [log(at), log(at + speed * 0.2)],
  (at, speed) => [ditch(at, speed * 0.36), carrot(at + speed * 0.18, 96)],
  (at, speed) => [log(at), carrot(at + 13 + speed * 0.3, 14)],
];

/** Any piece. `chance` gives a number from 0 up to 1, another one each time. */
export function pieceAt(at: number, speed: number, chance: () => number): Thing[] {
  return pieces[Math.floor(chance() * pieces.length)]!(at, speed);
}

/** How far it is from one piece to the next. The faster the hare, the less time there is between them. */
export function gapAfter(speed: number, chance: () => number): number {
  const hard = (speed - 215) / 215;
  return speed * (1.25 - 0.4 * hard + (0.7 - 0.3 * hard) * chance());
}

/** The first seven pieces are always the same, to learn the game with them. */
export function firstWay(): Way {
  return { things: pieces.slice(0, 7).flatMap((piece, index) => piece(420 + 400 * index, 220)), nextAt: 420 + 400 * 7 };
}
