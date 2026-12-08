/**
 * Scores CV conversion on the fixtures: runs the same steps as the "Improve with AI" button
 * (standard reading → AI per chunk via /api/parse-cv → merge) and checks the sections.
 *
 *   node scripts/import-eval/run.mjs              # against the dev server on :3000
 *   EVAL_URL=http://localhost:3100 node scripts/import-eval/run.mjs
 *   node scripts/import-eval/run.mjs --rules      # standard reading only (no AI)
 *   node scripts/import-eval/run.mjs --pause=45   # wait between CVs so the main model's per-minute budget refills
 */
import { createJiti } from "jiti";
import { FIXTURES, SUMMARY_RE } from "./fixtures.mjs";

const jiti = createJiti(import.meta.url);
const { parseCv, chunksForAi } = await jiti.import("../../src/lib/import/parse.ts");
const { aiToResumeParts, mergeWithRules } = await jiti.import("../../src/lib/import/ai-schema.ts");

const URL_BASE = process.env.EVAL_URL ?? "http://localhost:3000";
const RULES_ONLY = process.argv.includes("--rules");
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
const pause = Number(process.argv.find((a) => a.startsWith("--pause="))?.slice(8) ?? 0);

const toLines = (text) =>
  text.split("\n").map((raw) => {
    const bullet = raw.startsWith("• ");
    return { segments: (bullet ? raw.slice(2) : raw).split(" | ").map((s) => s.trim()).filter(Boolean), bullet, x: 0, size: 10, end: 0, gapBefore: false };
  });

const count = (s) => (s.type === "text" ? 1 : s.items.length);

async function convert(fx, i) {
  const lines = toLines(fx.text);
  const rules = parseCv(lines, "classic", "cv.pdf").resume.sections;
  if (RULES_ONLY) return { sections: rules, notes: [] };
  const ai = [];
  const notes = [];
  for (const [k, chunk] of chunksForAi(lines).entries()) {
    const res = await fetch(`${URL_BASE}/api/parse-cv`, {
      method: "POST",
      // A distinct address per CV so the site's own per-visitor limits don't block the run
      headers: { "Content-Type": "application/json", "x-forwarded-for": `10.9.${i}.${k + 1}` },
      body: JSON.stringify({ text: chunk.text, headings: chunk.headings, continued: k > 0 }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.cv) {
      notes.push(`part ${k + 1} failed: ${data.error ?? res.status}`);
      continue;
    }
    if (data.model) notes.push(`part ${k + 1}: ${data.model}`);
    ai.push(...aiToResumeParts(data.cv).sections);
  }
  return { sections: ai.length ? mergeWithRules(ai, rules).sections : rules, notes };
}

function score(fx, sections) {
  const problems = [];
  let hit = 0;
  for (const e of fx.expect) {
    const s = sections.find((x) => e.title.test(x.title));
    if (!s) problems.push(`missing ${e.title}`);
    else if (!new RegExp(`^(?:${e.type})$`).test(s.type)) problems.push(`"${s.title}" is ${s.type}, want ${e.type}`);
    else if (e.count && count(s) !== e.count) problems.push(`"${s.title}" has ${count(s)} entries, want ${e.count}`);
    else hit++;
  }
  const summaries = sections.filter((x) => x.type === "text" || SUMMARY_RE.test(x.title));
  if (summaries.length) problems.push(`summary kept: ${summaries.map((x) => `"${x.title}"`).join(", ")}`);
  return { hit, total: fx.expect.length, summary: summaries.length > 0, problems };
}

let hits = 0, total = 0, summaryKept = 0;
const started = Date.now();
for (const [i, fx] of FIXTURES.entries()) {
  if (only && !fx.name.toLowerCase().includes(only.toLowerCase())) continue;
  if (pause && i > 0 && !RULES_ONLY) await new Promise((r) => setTimeout(r, pause * 1000));
  const { sections, notes } = await convert(fx, i);
  const r = score(fx, sections);
  hits += r.hit;
  total += r.total;
  summaryKept += r.summary ? 1 : 0;
  console.log(`\n${r.problems.length ? "✗" : "✓"} ${fx.name}  (${r.hit}/${r.total})`);
  console.log(`  got: ${sections.map((s) => `${s.title} [${s.type}:${count(s)}]`).join(" · ")}`);
  for (const p of r.problems) console.log(`  - ${p}`);
  for (const n of notes) console.log(`  · ${n}`);
}
console.log(`\nSections right: ${hits}/${total} (${Math.round((100 * hits) / total)}%) · summaries kept: ${summaryKept} · ${Math.round((Date.now() - started) / 1000)}s`);
