/** What each chapter of class 101 covers in general. */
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

/** The page with everything in a chapter. */
export const bookPath = (id: string) => `/course/${id}/`;

/** The page of a lesson in the new notebook. */
export const notebookPath = (id: string) => `/notebooks/${id.toLowerCase()}/`;

/** Where a link to a file such as `D2-arrays.jnote` goes: to the older lesson while there is no such file yet. */
export const filePath = (file: string, files: string[]) => (files.includes(file) ? notebookPath : lessonPath)(file.split("-")[0]!);
