// Tables of test cases, and the function that tries them.

export interface Case {
  why: string;
  input: number[];
  expected: number;
}

export type Rule = (...input: number[]) => number;

/** Tries a rule with each case. Gives back a message for each one that fails. */
export function failuresOf(rule: Rule, cases: Case[]): string[] {
  const failures: string[] = [];
  for (const { why, input, expected } of cases) {
    const result = rule(...input);
    if (result !== expected) {
      failures.push(`${why}: expected ${expected}, but it was ${result}`);
    }
  }
  return failures;
}

/** Strength, armor, and the damage that should come out. */
export const damageCases: Case[] = [
  { why: "armor makes a hit weaker", input: [5, 2], expected: 3 },
  { why: "no armor", input: [5, 0], expected: 5 },
  { why: "as much armor as strength", input: [4, 4], expected: 1 },
  { why: "more armor than strength", input: [2, 9], expected: 1 },
];

/** Experience, and the level that should come out. */
export const levelCases: Case[] = [
  { why: "everybody begins at level 1", input: [0], expected: 1 },
  { why: "just before level 2", input: [9], expected: 1 },
  { why: "exactly level 2", input: [10], expected: 2 },
  { why: "just before level 3", input: [29], expected: 2 },
  { why: "exactly level 3", input: [30], expected: 3 },
  { why: "just before level 4", input: [59], expected: 3 },
  { why: "exactly level 4", input: [60], expected: 4 },
  { why: "far above level 4", input: [1000], expected: 4 },
];
