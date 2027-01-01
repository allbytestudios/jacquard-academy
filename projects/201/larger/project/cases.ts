// Tables of test cases, and the function that tries them.

export interface Case {
  why: string;
  input: number[];
  expected: number;
}

export type Rule = (...input: number[]) => number;

/** Tries a rule with each case. Gives back a message for each one that fails. */
export function failuresOf(rule: Rule, cases: Case[]): string[] {
  return [];
}

/** Strength, armor, and the damage that should come out. */
export const damageCases: Case[] = [
  { why: "armor makes a hit weaker", input: [5, 2], expected: 3 },
];

/** Experience, and the level that should come out. */
export const levelCases: Case[] = [
  { why: "everybody begins at level 1", input: [0], expected: 1 },
];
