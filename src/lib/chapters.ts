/** What each chapter teaches, for its overview. Titles, topics and milestones come from the engine. */
export const about: Record<string, string> = {
  "1": "Find your way around the editor, then learn variables, choices and loops. No experience needed.",
  "2": "Store information and work with it: words, lists, grids and objects. Every program is built on this.",
  "3": "Describe what your data looks like, so that mistakes are caught while you type. Then split a program into small, reusable pieces, and test that each one works.",
  "4": "Make sense of error messages, track down a bug step by step, and find your way around code you didn’t write.",
};

/** The page with everything in a chapter. For when there is no lesson to go to. */
export const chapterPath = (id: string) => `/course/${id}/`;
