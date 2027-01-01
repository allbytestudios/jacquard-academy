import { lessonPath } from "../lib/books";
import { course } from "../lib/course";
import type { Learner } from "./learner";

/** Whether anything was done yet, in any lesson or game. */
export const hasStarted = (learner: Learner): boolean =>
  course.some((chapter) => [...chapter.topics, chapter.milestone].some(({ id }) => learner.status(id) !== "not started"));

/**
 * Where to go on: in the first chapter whose game isn't finished, because whoever skipped lessons and finished the game
 * doesn't need to go back. It is only a suggestion: every chapter is open. When a chapter has nothing left to do because
 * its game isn't written yet, it is the next one.
 * A game that was started comes before the lessons. Undefined when the rest isn't written yet.
 */
export function nextUp(learner: Learner): { title: string; href: string } | undefined {
  const { progress } = learner;
  for (const chapter of course) {
    const { milestone } = chapter;
    if (progress.isMilestoneDone(milestone.id)) continue;
    const game = milestone.href ? { title: milestone.title, href: milestone.href } : undefined;
    if (game && progress.status(milestone.id) === "in progress") return game;
    const lesson = learner.next(chapter.topics);
    if (lesson) return { title: lesson.title, href: lessonPath(lesson.id) };
    if (game) return game;
  }
  return undefined;
}
