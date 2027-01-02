// The 5 chambers of the temple. # is a wall, and the viper comes in at the bottom and leaves at the top, in the middle.

import type { Square } from "../rules/squares";

export const size = 15;
export const mice = 7;
export const gate: Square = { column: 7, row: 0 };
export const way: readonly Square[] = [10, 11, 12, 13].map((row) => ({ column: 7, row }));

interface Chamber { name: string; /** Squares in a second. */ speed: number; map: readonly string[] }
const empty = "#.............#", wall = "###############";
const rows = (inside: Record<number, string>): string[] => Array.from({ length: size }, (_, row) => (row === 0 || row === size - 1 ? wall : (inside[row] ?? empty)));

export const chambers: readonly Chamber[] = [
  { name: "The fallen hall", speed: 6, map: rows({}) },
  { name: "The pillars", speed: 6.4, map: rows({ 4: "#...#.....#...#", 7: "#..#...#...#..#", 10: "#...#.....#...#" }) },
  { name: "The two walls", speed: 6.8, map: rows({ 5: "#..#######....#", 9: "#....##.####..#" }) },
  { name: "The well", speed: 7.2, map: rows({ 3: "#..##.....##..#", 4: "#..#.......#..#", 6: "#.....###.....#", 7: "#.....###.....#", 8: "#.....###.....#", 10: "#..#.......#..#", 11: "#..##.....##..#" }) },
  { name: "The last gate", speed: 7.6, map: rows({ 2: "#.....#.#.....#", 3: "#.....#.#.....#", 6: "#.####...####.#", 8: "#..#.......#..#", 9: "#..#.......#..#", 10: "#..#.......#..#" }) },
];

export const wallsOf = ({ map }: Chamber): Square[] => map.flatMap((line, row) => [...line].flatMap((sign, column) => (sign === "#" ? [{ column, row }] : [])));
