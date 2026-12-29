/** Lesson texts mark code with backticks and bold with two stars. */
export type Part = { kind: "text" | "code" | "strong"; text: string };

export function parts(text: string): Part[] {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).filter(Boolean).map((part) =>
    part.startsWith("`") ? { kind: "code", text: part.slice(1, -1) }
    : part.startsWith("**") ? { kind: "strong", text: part.slice(2, -2) }
    : { kind: "text", text: part });
}
