/** The strength of a hit. One in ten is lucky, and twice as strong. */
export function luckyStrength(strength: number, random: () => number = Math.random): number {
  return random() < 0.1 ? strength * 2 : strength;
}

/** A stand-in for chance: gives these values one after the other, and then the last one again and again. */
export function oneByOne(values: number[]): () => number {
  let next = 0;
  return () => {
    const value = values[Math.min(next, values.length - 1)]!;
    next = next + 1;
    return value;
  };
}
