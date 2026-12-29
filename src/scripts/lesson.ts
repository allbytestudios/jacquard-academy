import { course, before, lessons, type Task } from "@jacquard-engine/lessons";
import { checkChange, checkChoice, checkPrediction, checkProgram, Device, LessonProgress, mountCodeBox, runProgram, type CodeBox, type CodeBoxOptions, type ProgramResult, type StepName, type TaskResult } from "@engine/index";
import { parts } from "../lib/rich";
import { showTopics } from "./topics";

const at = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const article = document.querySelector<HTMLElement>("[data-lesson]")!;
const lesson = lessons[article.dataset.lesson!]!;
const device = await Device.open();
const progress = await LessonProgress.open(device.progress());
let ids = 0;

function add<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, className = "", text = ""): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = text;
  parent.append(node);
  return node;
}

function addRich(parent: HTMLElement, text: string): void {
  for (const part of parts(text)) part.kind === "text" ? parent.append(part.text) : add(parent, part.kind, "", part.text);
}

function addButton(parent: HTMLElement, text: string, action: () => unknown, className = ""): HTMLButtonElement {
  const button = add(parent, "button", className, text);
  button.type = "button";
  button.addEventListener("click", async () => {
    button.disabled = true;
    try { await action(); } finally { if (button.dataset.used === undefined) button.disabled = false; }
  });
  return button;
}

function refresh(): void {
  showTopics(progress);
  const status = progress.status(lesson.id);
  at("status").textContent = { "not started": "Not started", "in progress": "In progress", completed: "Completed" }[status];
  for (const link of article.querySelectorAll<HTMLElement>(".steps [data-step]")) {
    const done = progress.isDone(lesson, link.dataset.step as StepName);
    link.classList.toggle("done", done);
    link.setAttribute("aria-label", `${link.textContent}: ${done ? "done" : "not done"}`);
  }
}

const printed = ({ output, error }: ProgramResult): string =>
  [...output, ...(error ? [`${error.line ? `Line ${error.line}: ` : ""}${error.message}`] : [])].join("\n") || "(nothing was printed)";

/** What was checked and, once everything is right, one way to do it. */
function showChecks(parent: HTMLElement, { passed, problem, checks }: TaskResult, solution: string): void {
  if (problem) add(parent, "p", "", `${problem.line ? `Line ${problem.line}: ` : ""}${problem.message}`);
  const list = add(parent, "ul", "checks");
  for (const { name, passed, given, detail } of checks ?? []) {
    const row = add(list, "li", "", `${passed ? "✓" : "✗"} `);
    addRich(row, name);
    if (detail) add(row, "div", "soft", `${given.length > 0 ? `With ${given.join(", ")}: ` : ""}${detail}`);
  }
  if (!passed) return;
  const details = add(parent, "details");
  add(details, "summary", "", "One way to do it");
  details.addEventListener("toggle", () => addCode(details, solution, "One way to do it", { readOnly: true }), { once: true });
}

const boxes = new Set<CodeBox>();

/** The studio's editor for one program, with an explanation of every word and sign in it. */
function addCode(parent: HTMLElement, code: string, label: string, options: Partial<CodeBoxOptions> = {}): CodeBox {
  for (const old of boxes) if (!old.node.isConnected) { old.destroy(); boxes.delete(old); }
  const box = mountCodeBox(parent, {
    code, label,
    hasLesson: (topic) => topic !== lesson.id && lessons[topic] !== undefined,
    onTopic: (topic) => location.assign(`/lessons/${topic.toLowerCase()}/`),
    ...options,
  });
  boxes.add(box);
  return box;
}

/** An editor with a Run button. */
function addEditor(parent: HTMLElement, code: string, label: string): { program: CodeBox; buttons: HTMLElement } {
  const holder = add(parent, "div", "editor");
  const run = async () => {
    const result = await runProgram(article, program.code);
    output.textContent = printed(result);
    output.hidden = false;
    if (result.error) program.showProblem(result.error);
  };
  const program = addCode(holder, code, label, { onRun: run });
  const buttons = add(holder, "div", "buttons");
  const output = add(holder, "pre", "out");
  output.setAttribute("role", "status");
  output.hidden = true;
  addButton(buttons, "Run", run);
  addButton(buttons, "Start again", () => {
    program.code = code;
    program.showProblem();
    output.hidden = true;
  });
  return { program, buttons };
}

const titleOf = (id: string) => [...before, ...course.flatMap(({ topics }) => topics)].find((topic) => topic.id === id)?.title ?? id;

function addTask(parent: HTMLElement, task: Task, again?: () => void): void {
  const box = add(parent, "div", "task");
  add(box, "h3", "", task.title);
  addRich(add(box, "p"), task.text);
  const answer = document.createElement("div");
  answer.setAttribute("role", "status");

  /** Shows whether it was right, saves it, and returns the place for the reasons. */
  const finish = (passed: boolean, wrong: string): HTMLElement => {
    progress.record(lesson, task, passed);
    refresh();
    answer.replaceChildren();
    add(answer, "p", passed ? "right" : "wrong", passed ? "Right." : wrong);
    return answer;
  };
  const afterMistake = () => {
    const needs = (task.needs ?? []).filter((id) => id !== lesson.id);
    if (task.needs) {
      const look = add(answer, "p", "", "Worth another look: ");
      [lesson.id, ...needs].filter((id) => task.needs!.includes(id)).forEach((id, i) => {
        if (i > 0) look.append(", ");
        if (lessons[id]) add(look, "a", "", titleOf(id)).href = id === lesson.id ? "#explain" : `/lessons/${id.toLowerCase()}/`;
        else look.append(titleOf(id));
      });
    }
    if (again && task.kind !== "write") addButton(answer, "Try another one", again);
  };

  if (task.kind === "write") {
    const { program, buttons } = addEditor(box, task.code, `Your code for ${task.title}`);
    addButton(buttons, "Check", async () => {
      const result = await checkProgram(article, task, program.code);
      finish(result.passed, "Not yet.");
      showChecks(answer, result, task.solution);
      if (!result.passed) afterMistake();
    }, "primary");
    if (task.hints.length > 0) {
      const hints = add(box, "div");
      let shown = 0;
      const more = addButton(hints, "Show a hint", () => {
        const hint = document.createElement("p");
        addRich(hint, task.hints[shown++]!);
        more.before(hint);
        if (shown === task.hints.length) more.remove();
        else more.textContent = "Show another hint";
      });
    }
    box.append(answer);
  } else if (task.kind === "predict") {
    addCode(box, task.code, `Program to read: ${task.title}`, { readOnly: true });
    const label = add(box, "label", "", "What does it print?");
    const holder = add(box, "div", "editor");
    const input = add(holder, "textarea");
    label.htmlFor = input.id = `answer-${ids++}`;
    input.rows = 3;
    input.spellcheck = false;
    const check = addButton(holder, "Check my prediction", () => {
      if (input.value.trim() === "") return input.focus();
      check.dataset.used = "";
      input.readOnly = true;
      const { passed, written = input.value.trim() } = checkPrediction(task, input.value);
      // Quotes, commas and brackets don't count, but the learner sees where they belong.
      const tidied = written !== input.value.trim();
      input.value = written;
      input.rows = Math.max(3, written.split("\n").length);
      finish(passed, "Not quite.");
      if (tidied) add(answer, "p", "soft", "Your answer is now written the way JavaScript prints it.");
      add(answer, "p", "", "It prints:");
      add(answer, "pre", "", task.output.join("\n"));
      addRich(add(answer, "p"), task.why);
      if (!passed) afterMistake();
      const { change } = task;
      addRich(add(box, "p", change ? "" : "soft"), change?.text ?? "Now change the program and run it:");
      const { program, buttons } = addEditor(box, task.code, `Program: ${task.title}`);
      if (!change) return;
      const outcome = add(box, "div");
      outcome.setAttribute("role", "status");
      // Practice only: it doesn't count for progress.
      addButton(buttons, "Check my change", async () => {
        const result = await checkChange(article, change, program.code);
        outcome.replaceChildren();
        add(outcome, "p", result.passed ? "right" : "wrong", result.passed ? "Right." : "Not yet.");
        showChecks(outcome, result, change.solution);
      }, "primary");
    }, "primary");
    check.style.marginTop = ".6rem";
    box.append(answer);
  } else {
    const options = task.options.map((option, i) => {
      const button = addButton(box, "", () => {
        for (const other of options) { other.dataset.used = ""; other.disabled = true; }
        button.classList.add("picked");
        const { passed } = checkChoice(task, i);
        finish(passed, "Not the best choice.");
        const reasons = add(answer, "ul", "reasons");
        for (const { text, why, best } of task.options) {
          const row = add(reasons, "li");
          add(row, "strong", "", best ? "Best: " : "");
          addRich(row, text);
          add(row, "div", "soft");
          addRich(row.lastElementChild as HTMLElement, why);
        }
        if (!passed) afterMistake();
      }, "option");
      addRich(button, option.text);
      return button;
    });
    box.append(answer);
  }
}

for (const holder of article.querySelectorAll<HTMLElement>("[data-code]")) {
  const code = holder.textContent!;
  holder.replaceChildren();
  addEditor(holder, code, "Example program");
}
const tasksOf = (id: string) => at(id).querySelector<HTMLElement>(".tasks")!;
for (const task of lesson.examples) addTask(tasksOf("examples"), task);
for (const task of lesson.use) addTask(tasksOf("use"), task);
lesson.test.forEach((_, i) => {
  const box = add(tasksOf("test"), "div");
  const fill = () => {
    box.replaceChildren();
    addTask(box, progress.test(lesson)[i]!, () => {
      progress.nextVersion(lesson, i);
      fill();
      box.querySelector<HTMLElement>("textarea, button")?.focus();
    });
  };
  fill();
});
for (const task of [...lesson.more.examples, ...lesson.more.practice]) addTask(tasksOf("more"), task);

at("read").addEventListener("click", () => {
  progress.markRead(lesson.id);
  refresh();
  at("examples").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
});
// Completed without the final test means that the learner said so.
let known = progress.status(lesson.id) === "completed" && !progress.isDone(lesson, "test");
const labelKnown = () => (at("known").textContent = known ? "Undo: I don’t know this yet" : "I know this already");
at("known").addEventListener("click", () => {
  known = !known;
  progress.setKnown(lesson.id, known);
  labelKnown();
  refresh();
});
labelKnown();
at("unsaved").hidden = device.lasting;
refresh();
// The tasks have just been added, so the step in the address has moved.
if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
