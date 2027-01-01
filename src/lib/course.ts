/** The classes that are open, as the site shows them: their chapters, lessons and milestones, from the project.json of each book in course/. */
import { lessonPath } from "./books";

interface Entry { id: string; title: string; number: string; path?: string; link?: string; data?: { milestone?: boolean } }
interface Project { title: string; files: { title: string; number: string; data: { about: string }; files: Entry[] }[] }

export interface Topic {
  /** Progress is saved under it, so it never changes. */
  id: string;
  title: string;
  number: string;
  /** Its place in its book, or in a project of its own. */
  href: string;
  /** Otherwise it is coming soon. */
  ready: boolean;
}
/** The game at the end of a chapter, and its page if it can be played. */
export interface Milestone { id: string; title: string; href?: string }
export interface Chapter {
  /** Its address and its name in the page: "1" and up in 101, and "201-1" and up in 201. */
  id: string;
  /** "1" and up, in every class. */
  number: string;
  title: string;
  about: string;
  topics: Topic[];
  /** Not every chapter ends with one. */
  milestone?: Milestone;
}
export interface Class { number: string; title: string; chapters: Chapter[] }

const projects = import.meta.glob<Project>("../../course/**/project.json", { import: "default", eager: true });

/** In the order of their numbers. 101 is in course/ itself, and the others in a folder with their number. */
export const classes: Class[] = Object.entries(projects).map(([path, project]) => {
  const book = /(\d+)\/project\.json$/.exec(path)?.[1] ?? "101";
  const chapters = project.files.map(({ title, number: full, data, files }): Chapter => {
    const game = files.find(({ data }) => data?.milestone);
    const number = full.split(".").at(-1)!;
    return {
      id: book === "101" ? number : `${book}-${number}`, number, title, about: data.about,
      topics: files.filter((entry) => entry !== game).map(({ id, title, number, path, link }) => ({ id, title, number, href: link ?? lessonPath(id, book), ready: (path ?? link) !== undefined })),
      ...(game && { milestone: { id: game.id, title: game.title, ...(game.link && { href: game.link }) } }),
    };
  });
  return { number: book, title: project.title, chapters };
}).sort((a, b) => Number(a.number) - Number(b.number));

/** The chapters of all of them, in the order to take them. */
export const course: Chapter[] = classes.flatMap(({ chapters }) => chapters);
