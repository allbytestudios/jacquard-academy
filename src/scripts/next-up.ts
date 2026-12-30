import { course, lessons } from "@jacquard-engine/lessons";
import type { LessonProgress } from "@engine/progress";
import { lessonPath } from "../lib/books";

/** A lesson, at the first step that isn't done. The very first step is the top of the page. */
export function stepPath(progress: LessonProgress, id: string): string {
  const step = lessons[id] && progress.nextStep(lessons[id]);
  return `${lessonPath(id)}${step && step !== "explain" ? `#${step}` : ""}`;
}

/** Whether anything was done yet, in any lesson or game. */
export const hasStarted = (progress: LessonProgress): boolean =>
  course.some(({ chapters, milestone }) => [...chapters.flatMap(({ topics }) => topics), milestone].some(({ id }) => progress.status(id) !== "not started"));

/**
 * Where to go on: always in the newest open book, because whoever skipped lessons and finished the game doesn't need
 * to go back. A preview opens every book, but the milestones still decide here, so that it offers what a visitor gets.
 * A game that was started comes before the lessons. Undefined when the rest isn't written yet.
 */
export function nextUp(progress: LessonProgress): { title: string; href: string } | undefined {
  const reached = (at: number) => course.slice(0, at).every(({ milestone }) => progress.isMilestoneDone(milestone.id));
  const book = course.filter(({ id }, i) => progress.isUnlocked(id) && reached(i)).at(-1)!;
  const { milestone } = book;
  const game = milestone.ready && !progress.isMilestoneDone(milestone.id) ? { title: milestone.title, href: lessonPath(milestone.id) } : undefined;
  if (game && progress.status(milestone.id) === "in progress") return game;
  const lesson = progress.suggested(book.id);
  return lesson ? { title: lesson.title, href: stepPath(progress, lesson.id) } : game;
}
