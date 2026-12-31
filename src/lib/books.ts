/** What each book teaches, for its overview. Titles, chapters and milestones come from the engine. */
export const about: Record<string, string> = {
  "1": "Get to know the editor, then learn how programs remember things, make decisions and repeat steps.",
  "2": "Learn how programs store information and work with it, using text, lists, grids and objects.",
  "3": "Describe what your data looks like, so the editor can catch mistakes while you type. Then learn to split a program into small pieces you can reuse, and to test each one.",
  "4": "Learn to understand error messages, track down bugs step by step, and read code that someone else wrote.",
};

/** What each chapter of Programming 101 covers in general, for the new front page. */
export const chapterAbout: Record<string, string> = {
  "1": "Get familiar with the editor and primitive types, then write programs that make decisions and repeat steps.",
  "2": "Store and work with text, lists and objects, and handle values that are missing.",
  "3": "Describe your data with types, then split programs into functions and write test cases for them.",
  "4": "Design the shape of your data, and build objects that keep their inner workings private.",
  "5": "Make sense of error messages, track down bugs with the debugger, and read code someone else wrote.",
  "6": "Put everything together, starting with tic-tac-toe.",
};

/** The page of a lesson, or of a milestone that can be played. */
export const lessonPath = (id: string) => `/lessons/${id.toLowerCase()}/`;

/** The page with everything in a book. For when there is no lesson to go to. */
export const bookPath = (id: string) => `/course/${id}/`;
