/** What each book teaches, for its overview. Titles, chapters and milestones come from the engine. */
export const about: Record<string, string> = {
  "1": "Get to know the editor, then learn how programs remember things, make decisions and repeat steps.",
  "2": "Learn how programs store information and work with it, using text, lists, grids and objects.",
  "3": "Describe what your data looks like, so the editor can catch mistakes while you type. Then learn to split a program into small pieces you can reuse, and to test each one.",
  "4": "Learn to understand error messages, track down bugs step by step, and read code that someone else wrote.",
};

/** For the card of a game that can be played: what it is, what it uses from its book, and a picture of the finished game. */
export const games: Record<string, { what: string; uses: string; picture: string; alt: string }> = {
  "rock-paper-scissors": {
    what: "Write the rules, then play your own game against the computer.",
    uses: "variables, comparing, if and loops",
    picture: "/art/rock-paper-scissors.png",
    alt: "The finished game: both players’ choices, the score, and buttons for rock, paper and scissors.",
  },
};

/** The page of a lesson, or of a milestone that can be played. */
export const lessonPath = (id: string) => `/lessons/${id.toLowerCase()}/`;

/** The page with everything in a book. For when there is no lesson to go to. */
export const bookPath = (id: string) => `/course/${id}/`;
