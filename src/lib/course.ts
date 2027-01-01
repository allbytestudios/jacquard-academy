/** Class 101 as the site shows it: its chapters, lessons and milestones, from the list of its book, course/project.json. */
import project from "../../course/project.json";

interface Entry { id: string; title: string; number: string; path?: string; link?: string; data?: { milestone?: boolean } }

export interface Topic {
  /** Progress is saved under it, so it never changes. */
  id: string;
  title: string;
  number: string;
  /** Otherwise it is coming soon. */
  ready: boolean;
}
/** The game at the end of a chapter, and its page if it can be played. */
export interface Milestone { id: string; title: string; href?: string }
export interface Chapter {
  /** "1" and up. */
  id: string;
  title: string;
  about: string;
  topics: Topic[];
  milestone: Milestone;
}

export const title = project.title;

export const course: Chapter[] = project.files.map(({ title, number, data, files }) => {
  const entries: Entry[] = files;
  const game = entries.find(({ data }) => data?.milestone);
  if (!game) throw new Error(`The chapter "${title}" has no milestone`);
  return {
    id: number.split(".").at(-1)!, title, about: data.about,
    topics: entries.filter((entry) => entry !== game).map(({ id, title, number, path }) => ({ id, title, number, ready: path !== undefined })),
    milestone: { id: game.id, title: game.title, ...(game.link && { href: game.link }) },
  };
});
