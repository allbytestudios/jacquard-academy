/** A lesson of class 101, in its book. */
export const lessonPath = (id: string) => `/book/#${id}`;

/** A page that only has this lesson, of any class. */
export const notebookPath = (id: string) => `/notebooks/${id.toLowerCase()}/`;

/** The page with everything in a chapter of class 101. */
export const chapterPath = (id: string) => `/course/${id}/`;
