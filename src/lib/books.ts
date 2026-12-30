/** What each book teaches, for its overview. Titles, chapters and milestones come from the engine. */
export const about: Record<string, string> = {
  "1": "Get to know the editor, then learn how programs remember things, make decisions and repeat steps.",
  "2": "Learn how programs store information and work with it, using text, lists, grids and objects.",
  "3": "Describe what your data looks like, so the editor can catch mistakes while you type. Then learn to split a program into small pieces you can reuse, and to test each one.",
  "4": "Learn to understand error messages, track down bugs step by step, and read code that someone else wrote.",
};

/** One sentence about the game that ends each chapter, for the new front page. The chapters themselves come from the engine. */
export const games: Record<string, string> = {
  "rock-paper-scissors": "Write the rules, then play against the computer.",
  "guess-the-word": "Find a hidden word, one letter at a time.",
  "guess-the-number": "Find a secret number, with a hint after each guess: too low or too high.",
  battleship: "Find the ships hidden on a grid, one shot at a time.",
  "broken-game": "Work out why a game goes wrong, then fix it.",
  snake: "Steer a snake that grows with everything it eats.",
};

/** The page of a lesson, or of a milestone that can be played. */
export const lessonPath = (id: string) => `/lessons/${id.toLowerCase()}/`;

/** The page with everything in a book. For when there is no lesson to go to. */
export const bookPath = (id: string) => `/course/${id}/`;
