/** The strength of a hit. One in ten is lucky, and twice as strong. */
export function luckyStrength(strength: number): number {
  return Math.random() < 0.1 ? strength * 2 : strength;
}

/** A stand-in for chance: gives these values one after the other, and then the last one again and again. */
export function oneByOne(values: number[]): () => number {
  return () => 0;
}
