/** What each group of the course teaches, for its card on the front page. The topics themselves come from the engine. */
export const groups: Record<string, { title: string; about: string }> = {
  "0": { title: "First steps", about: "Find your way around the editor, then learn variables, choices and loops. No experience needed." },
  "1.1": { title: "Intro to data", about: "Store information and work with it: words, lists, grids and objects. Every program is built on this." },
  "1.2": { title: "Intro to types", about: "Describe what your data looks like, so that mistakes are caught while you type and not when the program runs." },
  "1.3": { title: "Intro to functions", about: "Split a program into small, reusable pieces, decide what goes in and out, and test that each piece works." },
  "1.4": { title: "Reading and debugging", about: "Make sense of error messages, track down a bug step by step, and find your way around code you didn’t write." },
};

/** The page with everything in a group. For when there is no lesson to go to. */
export const groupPath = (id: string) => `/course/${id.replace(".", "-")}/`;
