import { course, topicsOf } from "@jacquard-engine/lessons";

/**
 * The course as one book of chapters, for the new front page. The engine still has the older division into books, which
 * visitors see. Once the engine has this one, read it from there and delete this file.
 */
export interface Outline {
  number: number;
  title: string;
  /** Without an id, a lesson has no place in the engine yet. */
  lessons: { id?: string; title: string }[];
  /** Completing it completes the chapter. */
  milestone?: { id: string; title: string; what: string };
}

export const BOOK = "Programming 101";

const titles = new Map(course.flatMap(topicsOf).map(({ id, title }) => [id, title]));
const known = (...ids: string[]) => ids.map((id) => ({ id, title: titles.get(id) ?? id }));
const planned = (...names: string[]) => names.map((title) => ({ title }));

const chapters: Omit<Outline, "number">[] = [
  { title: "First steps", lessons: known("E1", "E2", "Q1", "Q2", "Q3", "Q4"),
    milestone: { id: "rock-paper-scissors", title: "Rock, paper, scissors", what: "Write the rules, then play against the computer." } },
  { title: "Data", lessons: known("D1", "D2", "D3", "D4", "D5"),
    milestone: { id: "guess-the-word", title: "Guess the word", what: "Find a hidden word, one letter at a time." } },
  { title: "Types and functions", lessons: [...known("T1", "T3", "T4", "T6", "F1", "F2", "F4"), ...planned("Writing test cases")],
    milestone: { id: "guess-the-number", title: "Guess the number", what: "Find a secret number, with a hint after each guess: too low or too high." } },
  { title: "Interfaces and objects", lessons: [...known("T2", "F3", "T5"), ...planned("Functions inside objects", "Many objects of one kind", "Keeping the inside private")],
    milestone: { id: "battleship", title: "Battleship", what: "Find the ships hidden on a grid, one shot at a time." } },
  { title: "Reading and debugging", lessons: known("R1", "R2", "R3", "R4"),
    milestone: { id: "repair", title: "A broken game to repair", what: "Work out why a game goes wrong, then fix it." } },
  { title: "Two larger games", lessons: planned("Tic-tac-toe", "Snake") },
];

export const outline: Outline[] = chapters.map((chapter, i) => ({ number: i + 1, ...chapter }));
