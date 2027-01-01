import { course, type Chapter } from "../lib/course";
import type { Learner } from "./learner";

/** Whether anything was done yet, in any lesson or game. */
export const hasStarted = (learner: Learner): boolean =>
  course.some((chapter) => [...chapter.topics, ...(chapter.milestone ? [chapter.milestone] : [])].some(({ id }) => learner.status(id) !== "not started"));

/** A chapter is completed with its game, or with its lessons if it has no game. */
export const isDone = (learner: Learner, { topics, milestone }: Chapter): boolean =>
  milestone ? learner.progress.isMilestoneDone(milestone.id) : topics.every(({ id, ready }) => ready && learner.status(id) === "completed");

/**
 * Where to go on: in the first chapter whose game isn't finished, because whoever skipped lessons and finished the game
 * doesn't need to go back. It is only a suggestion: every chapter is open. When a chapter has nothing left to do because
 * its game isn't written yet, it is the next one.
 * A game that was started comes before the lessons. Undefined when the rest isn't written yet.
 */
export function nextUp(learner: Learner): { title: string; href: string; chapter: Chapter } | undefined {
  for (const chapter of course) {
    const { milestone } = chapter;
    if (isDone(learner, chapter)) continue;
    const game = milestone?.href ? { title: milestone.title, href: milestone.href, chapter } : undefined;
    if (game && learner.status(milestone!.id) === "in progress") return game;
    const lesson = learner.next(chapter.topics);
    if (lesson) return { title: lesson.title, href: lesson.href, chapter };
    if (game) return game;
  }
  return undefined;
}
