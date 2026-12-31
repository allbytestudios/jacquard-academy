import { course, topicsOf } from "../lib/lessons";
import { lessonPath } from "../lib/books";
import type { Learner } from "./learner";

/** Whether anything was done yet, in any lesson or game. */
export const hasStarted = (learner: Learner): boolean =>
  course.some((chapter) => [...topicsOf(chapter), chapter.milestone].some(({ id }) => learner.status(id) !== "not started"));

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
    const game = milestone.ready ? { title: milestone.title, href: lessonPath(milestone.id) } : undefined;
    if (game && progress.status(milestone.id) === "in progress") return game;
    const lesson = learner.next(topicsOf(chapter));
    if (lesson) return { title: lesson.title, href: learner.pathTo(lesson.id) };
    if (game) return game;
  }
  return undefined;
}
