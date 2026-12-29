/** What each book teaches, for its overview. Titles, chapters and milestones come from the engine. */
export const about: Record<string, string> = {
  "1": "Find your way around the editor, then learn variables, choices and loops. No experience needed.",
  "2": "Store information and work with it: words, lists, grids and objects. Every program is built on this.",
  "3": "Describe what your data looks like, so that mistakes are caught while you type. Then split a program into small, reusable pieces, and test that each one works.",
  "4": "Make sense of error messages, track down a bug step by step, and find your way around code you didn’t write.",
};

/** The page of a lesson, or of a milestone that can be played. */
export const lessonPath = (id: string) => `/lessons/${id.toLowerCase()}/`;

/** The page with everything in a book. For when there is no lesson to go to. */
export const bookPath = (id: string) => `/course/${id}/`;
