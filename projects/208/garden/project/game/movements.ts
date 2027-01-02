// Which cells of the pictures belong to which movement, how fast they follow each other, and when there's something to hear.

export interface Movement {
  cells: readonly number[];
  perSecond: number;
  /** What to hear, and in which cell. 0 is the first one. */
  sounds?: readonly { sound: string; cell: number; volume?: number }[];
}

export const mother: Record<"hover" | "fly" | "caught" | "happy", Movement> = {
  hover: { cells: [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 4, 2, 3], perSecond: 13 },
  fly: { cells: [0, 1, 2, 3], perSecond: 22, sounds: [{ sound: "wings", cell: 2 }] },
  caught: { cells: [5, 6], perSecond: 14 },
  happy: { cells: [7, 8], perSecond: 10 },
};

export const cat: Record<"stroll" | "look" | "hunt", Movement> = {
  stroll: { cells: [0, 1, 2, 3], perSecond: 5, sounds: [{ sound: "paw", cell: 0 }, { sound: "paw-2", cell: 2 }] },
  look: { cells: [4, 4, 5], perSecond: 5 },
  hunt: { cells: [6, 7, 8, 9], perSecond: 13, sounds: [{ sound: "paw", cell: 0, volume: 2 }, { sound: "paw-2", cell: 2, volume: 2 }] },
};
