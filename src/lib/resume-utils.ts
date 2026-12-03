import type { PersonalInfo, Resume, Section } from "./types";

export interface TextRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
}

/**
 * Tiny inline formatter shared by preview, PDF and DOCX renderers.
 * Supports **bold** and *italic*. Anything else is plain text.
 */
export function parseRich(input: string): TextRun[] {
  const runs: TextRun[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g;
  let last = 0;
  for (const m of input.matchAll(re)) {
    const i = m.index ?? 0;
    if (i > last) runs.push({ text: input.slice(last, i) });
    const tok = m[0];
    if (tok.startsWith("**")) runs.push({ text: tok.slice(2, -2), bold: true });
    else runs.push({ text: tok.slice(1, -1), italic: true });
    last = i + tok.length;
  }
  if (last < input.length) runs.push({ text: input.slice(last) });
  return runs;
}

/** Split a textarea value into non-empty trimmed lines (leading bullet chars removed). */
export function lines(value: string): string[] {
  return value
    .split("\n")
    .map((l) => l.replace(/^\s*[-•●▪–*]\s+/, "").trim())
    .filter(Boolean);
}

export interface RichLine {
  /** Main text (may contain **bold** / *italic*) */
  text: string;
  /** Right-aligned text: a date, grade, award year… written after " | " */
  right: string;
  bullet: boolean;
}

/**
 * Parse a multi-line field. "- " / "• " at the start makes a bullet; " | " splits off
 * right-aligned text ("Dean's List | 2023", "GPA | 3.9 / 4.0").
 */
export function richLines(value: string, allBullets = false): RichLine[] {
  return value
    .split("\n")
    .map((raw) => {
      let t = raw.trim();
      let bullet = allBullets;
      const m = t.match(/^[-•●▪–]\s+|^\*\s+/);
      if (m) {
        bullet = true;
        t = t.slice(m[0].length);
      }
      let right = "";
      const cut = t.lastIndexOf(" | ");
      if (cut > 0 && t.length - cut - 3 <= 40) {
        // The right side is plain text; rebalance any bold/italic markers the split cut through.
        right = t.slice(cut + 3).replace(/\*/g, "").trim();
        t = balanceMarkers(t.slice(0, cut).trim());
      }
      return { text: t, right, bullet };
    })
    .filter((l) => l.text || l.right);
}

/** Close a "**" or "*" left open (e.g. "**Honors: Prize" → "**Honors: Prize**"). */
function balanceMarkers(t: string): string {
  const doubles = (t.match(/\*\*/g) ?? []).length;
  if (doubles % 2) t = t.replace(/\s*$/, "**");
  const singles = (t.replace(/\*\*/g, "").match(/\*/g) ?? []).length;
  if (singles % 2) t += "*";
  return t;
}

export function contactParts(p: PersonalInfo): string[] {
  return [p.location, p.email, p.phone, p.website, p.linkedin].map((s) => s.trim()).filter(Boolean);
}

/** "PhD, History of Art" → ["PhD", ", History of Art"] */
export function splitDegree(degree: string): [string, string] {
  const i = degree.indexOf(",");
  if (i === -1) return [degree, ""];
  return [degree.slice(0, i), degree.slice(i)];
}

export function visibleSections(resume: Resume): Section[] {
  return resume.sections.filter((s) => s.visible && !isSectionEmpty(s));
}

export function isSectionEmpty(s: Section): boolean {
  if (s.type === "text") return !s.content.trim();
  return s.items.length === 0;
}

export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function fileBaseName(resume: Resume): string {
  const base = (resume.personal.fullName || resume.name || "resume").trim();
  return base.replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_|_$/g, "") + "_Resume";
}
