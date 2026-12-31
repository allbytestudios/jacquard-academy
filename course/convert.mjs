// Turns lessons from the engine's old format into .jnote files, once. Afterwards the files are the lessons, and are changed by hand.
// `node course/convert.mjs <folder of jacquard-engine> O1 T2`. It never replaces a file that exists. Delete this script when all lessons are here.
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [engine, ...ids] = process.argv.slice(2);
if (!engine || ids.length === 0) {
  console.error("node course/convert.mjs <folder of jacquard-engine> <ids of lessons>");
  process.exit(2);
}
const { build } = createRequire(join(resolve(engine), "package.json"))("esbuild");
const folder = await mkdtemp(join(tmpdir(), "lessons-"));
let lessons, glossary;
try {
  await build({ entryPoints: [join(engine, "packages/lessons/src/index.ts")], bundle: true, format: "esm", outfile: join(folder, "lessons.mjs"), logLevel: "error" });
  const source = await import(pathToFileURL(join(folder, "lessons.mjs")).href);
  source.showDrafts(); // the newest version of everything
  ({ lessons, glossary } = source);
} finally {
  await rm(folder, { recursive: true });
}

const block = (kind, code) => `\`\`\`${kind}\n${code.replace(/\n$/, "")}\n\`\`\``;
const fold = (title, ...inside) => `::: ${title}\n${inside.join("\n\n")}\n:::`;
const table = ({ items }) => [["Position", ...items.keys()], items.map(() => "---").concat("---"), ["Value", ...items]].map((row) => `| ${row.join(" | ")} |`).join("\n");

/** A value as code. Old checks write a map as an object, and the program says which variables are maps. */
const literal = (value, name, code) => (new RegExp(`\\b${name}: Map<`).test(code) ? `new Map(${JSON.stringify(Object.entries(value))})` : JSON.stringify(value));

function testOf({ checks = [], types = [], solution }) {
  const cases = [
    ...types.map(({ name, allows, refuses }) => [name, ...allows.map((line) => `  allows ${line}`), ...refuses.map((line) => `  refuses ${line}`)]),
    ...checks.map(({ name, given = {}, versions = {}, holds = {}, prints = [] }) => [
      name,
      ...Object.entries(given).map(([key, value]) => `  given ${key} = ${literal(value, key, solution)}`),
      ...Object.entries(versions).flatMap(([key, code]) => [`  swap ${key}`, ...code.split("\n").map((line) => `    ${line}`)]),
      ...Object.entries(holds).map(([key, value]) => `  expect ${key} is ${literal(value, key, solution)}`),
      ...prints.map((line) => `  prints ${JSON.stringify(line)}`),
    ]),
  ];
  return block("test", cases.flat().join("\n"));
}

const solutionOf = (code) => fold("One way to do it", block("ts solution", code));

function taskOf(task) {
  const parts = [`### ${task.title} {#${task.id}}`, task.text];
  if (task.kind === "write") {
    parts.push(block("ts", task.code), testOf(task));
    task.hints.forEach((hint, i) => parts.push(fold(task.hints.length > 1 ? `Hint ${i + 1}` : "Hint", hint)));
    parts.push(solutionOf(task.solution));
  } else if (task.kind === "predict") {
    parts.push(block("ts", task.code), fold("Why does it print that?", task.why));
    if (task.change) {
      const { text, output, solution } = task.change;
      parts.push(text, block("test", [`it prints ${output.join(", then ")}`, ...output.map((line) => `  prints ${JSON.stringify(line)}`)].join("\n")), solutionOf(solution));
    }
  } else {
    parts.push("Decide first, and then open the answers.");
    for (const { text, best, why } of task.options) parts.push(fold(text.replaceAll("\n", " "), `${best ? "**This is the best choice.** " : ""}${why}`));
  }
  return parts;
}

function fileOf(lesson) {
  const top = ["---", "jnote: 1", `id: ${lesson.id}`, `title: ${lesson.title}`, `goal: ${lesson.goal}`, "license: CC BY-SA 4.0", ...(lesson.typed ? ["types: yes"] : []), "bits: no", "released: no", "---"].join("\n");
  const explain = lesson.explain.flatMap((part) => {
    if (part.kind === "text") return [part.text];
    if (part.kind === "list") return [table(part)];
    return [block("ts", part.code), ...(part.repaired ? [`TODO a test for the repaired program:\n${block("ts solution", part.repaired)}`] : []), ...(part.then ?? []).map((inner) => (inner.kind === "text" ? inner.text : table(inner)))];
  });
  const [first, others] = [lesson.test.map(([task]) => task), lesson.test.flatMap(([, ...rest]) => rest)];
  const more = [...others, ...lesson.more.examples, ...lesson.more.practice];
  return `${[
    top,
    "## Spec", ...explain,
    "## Test cases", "Before you run each program, decide what you think it prints. Then run it and compare.", ...lesson.examples.flatMap(taskOf),
    "## Development", ...lesson.use.flatMap(taskOf),
    "## Verify", "These problems need this lesson, something from an earlier one, or both.", ...first.flatMap(taskOf),
    ...(more.length > 0 ? ["## More practice {optional}", "You don't need these to finish the lesson.", ...more.flatMap(taskOf)] : []),
    ...(lesson.more.links.length > 0 ? ["## Elsewhere", lesson.more.links.map(({ title, url }) => `- [${title}](${url})`).join("\n")] : []),
  ].join("\n\n")}\n`;
}

const wordsFile = join(import.meta.dirname, "words.json");
const words = JSON.parse(await readFile(wordsFile, "utf8"));

for (const id of ids) {
  const lesson = lessons[id];
  if (!lesson) throw new Error(`There's no lesson ${id}.`);
  const file = join(import.meta.dirname, `${id}-${lesson.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.jnote`);
  if (existsSync(file)) {
    console.log(`kept, because it exists: ${file}`);
    continue;
  }
  await writeFile(file, fileOf(lesson));
  console.log(`written: ${file}`);
  // The words that this lesson teaches can link to it now.
  for (const [word, { topic }] of Object.entries(glossary)) if (topic === id && words[word]) words[word].topic = basename(file);
}
await writeFile(wordsFile, `{\n${Object.entries(words).map(([word, entry]) => `  ${JSON.stringify(word)}: ${JSON.stringify(entry)}`).join(",\n")}\n}\n`);
