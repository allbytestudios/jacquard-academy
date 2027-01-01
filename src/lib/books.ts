/** The page of a whole book: 101 is at /book/, and the others at /book/201/ and so on. */
export const bookPath = (number: string) => (number === "101" ? "/book/" : `/book/${number}/`);

/** A lesson in its book. */
export const lessonPath = (id: string, number = "101") => `${bookPath(number)}#${id}`;

/** Lessons that are a project with files of its own, from projects/. */
export const projectPath = (number: string, name: string) => `${bookPath(number)}${name}/`;

/** A page that only has this lesson, of any class. */
export const notebookPath = (id: string) => `/notebooks/${id.toLowerCase()}/`;

/** The page with everything in a chapter. */
export const chapterPath = (id: string) => `/course/${id}/`;
