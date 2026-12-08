import type { EducationItem, ExperienceItem, ListItem, PersonalInfo, Resume, Section, SectionType, SkillItem, TemplateId } from "../types";
import { uid } from "../resume-utils";
import type { CvLine } from "./extract";

/* ───────────────────────── patterns ───────────────────────── */

const MONTH =
  "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?|Spring|Summer|Fall|Autumn|Winter)\\.?";
const YEAR = "(?:19|20)\\d{2}";
const ONE_DATE = `(?:(?:${MONTH},?\\s+)?${YEAR}|\\d{1,2}/${YEAR}|${MONTH}\\s*(?:-|–|—)\\s*${MONTH}\\s+${YEAR})`;
const END = `(?:${ONE_DATE}|\\d{2}|Present|Current|Now|Ongoing|Today)`;
const RANGE = `(?:(?:Expected|Anticipated|Since|From)\\s+)?${ONE_DATE}(?:\\s*(?:-|–|—|to|until)\\s*${END})?(?:\\s*(?:,|&|and)\\s*${ONE_DATE}(?:\\s*(?:-|–|—)\\s*${END})?)*`;
const DATE_ONLY_RE = new RegExp(`^\\(?${RANGE}\\)?\\.?$`, "i");
const TRAILING_DATE_RE = new RegExp(`(?:[,|•·–—-]\\s*|\\s+|\\()\\(?(${RANGE})\\)?\\.?$`, "i");
const LEADING_DATE_RE = new RegExp(`^\\(?(${RANGE})\\)?\\s*(?:[:|•·–—-]|\\s{2,})\\s*`, "i");

const US_STATE = "A[LKZR]|C[AOT]|D[EC]|FL|GA|HI|I[ADLN]|K[SY]|LA|M[ADEINOST]|N[CDEHJMVY]|O[HKR]|PA|RI|S[CD]|T[NX]|UT|V[AT]|W[AIVY]";
// "City, ST", "City, Country" (capitalised words only, so "PhD, Neuroscience"-like text is rare), "Remote"
const CAP_WORDS = "[A-Z][\\p{L}.'’-]*(?:\\s+[A-Z][\\p{L}.'’-]*){0,3}";
const DEGREE_LIKE = /^(?:A\.?B|B\.?A|B\.?S|M\.?A|M\.?S|MBA|Ph\.?D|J\.?D|M\.?D|BS|BA|MS|MA)\b/;
const LOCATION_RE = new RegExp(
  `^(?:Remote|Online|Virtual|Hybrid|${CAP_WORDS},?\\s+(?:${US_STATE})(?:\\s+\\d{5})?|${CAP_WORDS},\\s*${CAP_WORDS})(?:\\s*\\((?:Remote|Hybrid)\\))?$`,
  "u",
);
const ORGISH_RE = /\b(?:universit|college|school|department|program|institut|laborator|lab|center|centre|hospital|society|foundation|inc|llc|ltd|corp)/i;

const EMAIL_RE = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?\(?\d{2,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,4}/;
const LINKEDIN_RE = /(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/[^\s|•,;]+/i;
const URL_RE = /(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|org|net|edu|io|dev|me|co|ai|app|info|site|xyz|github\.io)(?:\/[^\s|•,;]*)?/i;
const PRONOUN_RE = /\(?\b(?:she\/her(?:\/hers)?|he\/him(?:\/his)?|they\/them(?:\/theirs)?|she\/they|he\/they)\b\)?/i;

const INSTITUTION_RE = /universit|college|school|institut|academy|polytechnic|conservatory|lycée|gymnasium|madrasa|campus/i;
const DEGREE_RE =
  /\b(?:A\.?B\.?|B\.?A\.?|B\.?S\.?c?\.?|M\.?A\.?|M\.?S\.?c?\.?|MBA|M\.?Phil|Ph\.?\s?D\.?|J\.?D\.?|M\.?D\.?|Ed\.?[MD]\.?|M\.?P\.?[PA]\.?|LL\.?[MB]\.?|BBA|BEng|MEng|B\.?Tech|M\.?Tech|Bachelor|Master|Doctor(?:ate)?|Diploma|Associate|Certificate|Candidate|Concentration|Major|Minor|HSC|SSC|A[- ]Levels?|O[- ]Levels?|IB|Higher Secondary|High School|GED)\b/i;
const JOB_TITLE_RE =
  /\b(?:assistant|intern|analyst|manager|engineer|director|fellow|researcher|lead|president|coordinator|associate|consultant|officer|teacher|tutor|developer|volunteer|chair|member|founder|specialist|instructor|editor|writer|designer|scientist|lecturer|professor|advisor|adviser|head|captain|representative|secretary|treasurer|organizer|ambassador|trainee|apprentice|technician|clerk|supervisor|executive|administrator|producer|counselor|mentor|student)\b/i;
const ORG_RE = /\b(?:inc|llc|ltd|corp|company|co\.|group|bank|lab(?:oratory)?|center|centre|foundation|institute|university|college|school|hospital|agency|ministry|council|association|society|club|partners|capital|consulting|technologies|labs|press|journal|museum|organization|organisation)\b/i;

/* ───────────────────────── headings ───────────────────────── */

/** Summary, profile, objective and similar headings. Harvard-style resumes and CVs leave these out. */
export const SUMMARY_TITLE_RE =
  /^(?:(?:professional|career|personal|executive|profile|brief) )?(?:summary|profile|objective|overview)(?: of qualifications)?$|^about me$|personal statement|career (?:goal|aim)s?/;

/** Father's name, date of birth, religion… common on South Asian CVs, never on a Harvard-style one. */
export const PERSONAL_DETAILS_RE = /^personal (?:details|information|info|data|particulars|profile)$/;

const HEADING_RULES: [RegExp, SectionType][] = [
  [/educat|academic (?:background|history|qualifications?|records?|credentials)|^qualifications?$/, "education"],
  // Summary-type sections: recognised so they can be left out (Harvard-style resumes have none)
  [SUMMARY_TITLE_RE, "text"],
  [PERSONAL_DETAILS_RE, "text"],
  [/publication|presentation|conference|talks?\b|award|honou?rs?\b|fellowship|grant|scholarship|certific|licen[cs]e|reference|membership|affiliation|course|training|workshop|seminar|achievement|expertise|research interests?|works? in progress|patent|exhibition|press|recognition|invited/, "list"],
  [/skill|technical|languages?|competenc|tools|interests|hobbies|techniques|technolog|proficienc|additional information/, "skills"],
  [/experience|employment|work|career|intern|research|teaching|leadership|activit|extracurricular|volunteer|service|projects?|positions|involvement|appointments/, "experience"],
];

/** Section type a heading implies ("Publications" → list), or null when it isn't a known heading. */
export function headingType(text: string): SectionType | null {
  const t = text.toLowerCase().replace(/[^a-z& ]+/g, " ").replace(/\s+/g, " ").trim();
  if (!t || t.split(" ").length > 6) return null;
  for (const [re, type] of HEADING_RULES) if (re.test(t)) return type;
  return null;
}

function isHeading(line: CvLine): SectionType | "custom" | null {
  if (line.bullet || line.segments.length > 1) return null;
  if (/:\s*\S/.test(line.segments[0])) return null; // "Tools: SQL, Python" is content, not a heading
  if (/^["“‘'(]/.test(line.segments[0])) return null; // quoted titles inside a section
  const text = line.segments[0].replace(/[:\s]+$/, "");
  if (text.length > 48 || /\d/.test(text) || /[.,;]$/.test(text)) return null;
  const known = headingType(text);
  const caps = text === text.toUpperCase();
  // Mixed-case lines that merely contain a heading word are content, not headings:
  // a degree ("Secondary School Certificate (SSC)") or "Role, Organization" ("Intern, Finance Department").
  if (known && !caps && (DEGREE_RE.test(text) || /\(/.test(text) || JOB_TITLE_RE.test(text.split(",")[0]) && text.includes(","))) return null;
  if (known) return known;
  const letters = text.replace(/[^A-Za-z]/g, "");
  if (letters.length >= 4 && letters === letters.toUpperCase() && text.split(/\s+/).length <= 5) return "custom";
  return null;
}

const SMALL = new Set(["and", "or", "of", "in", "the", "for", "to", "a", "an", "on", "at", "&"]);
function titleCase(s: string): string {
  if (s !== s.toUpperCase()) return s;
  return s
    .toLowerCase()
    .split(/\s+/)
    .map((w, i) => (i > 0 && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

/* ───────────────────────── helpers ───────────────────────── */

const text = (l: CvLine) => l.segments.join(" ");
const isDate = (s: string) => DATE_ONLY_RE.test(s.trim());
const isLocation = (s: string) => {
  const t = s.trim();
  return LOCATION_RE.test(t) && !DEGREE_LIKE.test(t) && !ORGISH_RE.test(t) && !JOB_TITLE_RE.test(t);
};
const clean = (s: string) => s.replace(/^[\s,;|•·–—-]+|[\s,;|•·–—-]+$/g, "");

/** Pull a date out of a string (only when it is a separate segment or trailing/leading chunk). */
function takeDate(s: string): { date: string; rest: string } {
  const t = s.trim();
  if (isDate(t)) return { date: t.replace(/^\(|\)\.?$/g, ""), rest: "" };
  const m = t.match(TRAILING_DATE_RE);
  if (m && m.index !== undefined && m.index > 0) return { date: m[1], rest: t.slice(0, m.index).replace(/[\s,|•·–—-]+$/, "") };
  const l = t.match(LEADING_DATE_RE);
  if (l) return { date: l[1], rest: t.slice(l[0].length) };
  return { date: "", rest: t };
}

function takeLocation(s: string): { location: string; rest: string } {
  const t = s.trim();
  if (isLocation(t)) return { location: t, rest: "" };
  // "Organization, City, ST" or "Organization | City, ST"
  const m = t.match(new RegExp(`(?:\\s+[|•·–—-]\\s+|,\\s+)([A-Z][\\p{L}.'’ -]+,\\s*(?:${US_STATE}))$`, "u"));
  if (m && m.index !== undefined) return { location: m[1], rest: t.slice(0, m.index) };
  return { location: "", rest: t };
}

interface Fields {
  texts: string[];
  date: string;
  location: string;
}

/** Split header lines of an entry into free texts + date + location. */
function analyse(lines: CvLine[]): Fields {
  const f: Fields = { texts: [], date: "", location: "" };
  for (const l of lines) {
    for (const seg of l.segments) {
      let rest = clean(seg);
      if (!f.date) {
        const d = takeDate(rest);
        if (d.date) {
          f.date = d.date;
          rest = clean(d.rest);
        }
      }
      if (rest && !f.location) {
        const loc = takeLocation(rest);
        if (loc.location) {
          f.location = loc.location;
          rest = loc.rest;
        }
      }
      rest = rest.replace(/^[\s,|•·–—-]+|[\s,|•·–—-]+$/g, "");
      if (rest) f.texts.push(rest);
    }
  }
  // "Organization | Title" or "Title — Organization" on a single line
  if (f.texts.length === 1) {
    const parts = f.texts[0].split(/\s+[|•·–—]\s+|\s+-\s+/);
    if (parts.length === 2) f.texts = parts;
  }
  // "Co-leader and Mentor, Harvard Medical School" → title + organization
  for (let i = 0; i < f.texts.length && f.texts.length < 3; i++) {
    const t = f.texts[i];
    const cut = t.lastIndexOf(", ");
    if (cut > 0 && JOB_TITLE_RE.test(t.slice(0, cut)) && (ORG_RE.test(t.slice(cut + 2)) || INSTITUTION_RE.test(t.slice(cut + 2)))) {
      f.texts.splice(i, 1, t.slice(cut + 2), t.slice(0, cut));
      break;
    }
  }
  return f;
}

/* ───────────────────────── entry grouping ───────────────────────── */

interface RawEntry {
  headers: CvLine[];
  bullets: string[];
  bulletX: number;
}

const hasDateSide = (l: CvLine) => l.segments.slice(1).some(isDate) || (l.segments.length === 1 && !!takeDate(l.segments[0]).date && !!takeDate(l.segments[0]).rest);
const hasSide = (l: CvLine) => l.segments.length > 1 || l.segments.some((s) => isDate(s) || isLocation(s)) || !!takeDate(text(l)).date;

/** Right edge of the widest line (PDF only); a previous line reaching it was probably wrapped. */
let maxEnd = 0;
const wasWrapped = (prev: CvLine | undefined) => !!prev && maxEnd > 0 && prev.end >= maxEnd * 0.86 && prev.segments.length === 1;

function isContinuation(line: CvLine, prev: CvLine | undefined, bulletX: number): boolean {
  if (!prev || line.bullet || line.gapBefore) return false;
  // A line with its own right-hand column (location / date) starts something new
  if (line.segments.length > 1 || line.segments.some(isDate)) return false;
  if (/^[a-z(,;&]/.test(line.segments[0])) return true;
  if (wasWrapped(prev)) return true;
  return line.x > bulletX + 4; // hanging indent: wrapped bullet text sits right of the bullet glyph
}

function groupEntries(lines: CvLine[], education: boolean): RawEntry[] {
  const entries: RawEntry[] = [];
  let cur: RawEntry | null = null;
  let prev: CvLine | undefined;

  for (const line of lines) {
    if (line.bullet) {
      if (!cur) entries.push((cur = { headers: [], bullets: [], bulletX: line.x }));
      cur.bullets.push(text(line));
      cur.bulletX = line.x;
    } else if (cur && cur.bullets.length > 0 && prev?.bullet && isContinuation(line, prev, cur.bulletX)) {
      cur.bullets[cur.bullets.length - 1] += " " + text(line);
      prev = { ...line, bullet: true };
      continue;
    } else {
      const sidesSoFar = cur ? cur.headers.filter(hasSide).length : 0;
      const indented = !!cur?.headers.length && line.x > cur.headers[0].x + 8;
      const startNew =
        !cur ||
        cur.bullets.length > 0 ||
        line.gapBefore ||
        (hasSide(line) && sidesSoFar >= 2 && !indented) ||
        // Each dated line is its own role: "Head TA … Spring 2020" / "TA … Spring 2021"
        (!education && !indented && hasDateSide(line) && cur.headers.some(hasDateSide)) ||
        (education && INSTITUTION_RE.test(line.segments[0]) && cur.headers.some((h) => DEGREE_RE.test(text(h))));
      if (startNew) entries.push((cur = { headers: [line], bullets: [], bulletX: line.x }));
      else cur!.headers.push(line);
    }
    prev = line;
  }
  return entries;
}

function toExperience(e: RawEntry, prev: ExperienceItem | undefined): ExperienceItem {
  // The first two header lines describe the role; later lines (advisor, project…) become bullets.
  const head = e.headers.slice(0, 2);
  const extra = e.headers.slice(2).map(text);
  const f = analyse(head);
  const long = f.texts.filter((t) => t.split(/\s+/).length > 12);
  const short = f.texts.filter((t) => !long.includes(t));
  const [org0 = "", title0 = "", ...more] = short;
  let organization = org0;
  let title = title0;
  if (prev && head.length === 1 && !f.location && short.length === 1) {
    // Another role at the same organization: "Doctoral Researcher   Sept 2017 – Nov 2023"
    return { id: uid(), organization: prev.organization, location: prev.location, title: org0, date: f.date, bullets: [...long, ...extra, ...e.bullets].join("\n") };
  }
  if (JOB_TITLE_RE.test(organization) && !JOB_TITLE_RE.test(title) && (ORG_RE.test(title) || !ORG_RE.test(organization))) {
    [organization, title] = [title, organization];
  }
  if (!organization && prev) {
    organization = prev.organization;
    if (!f.location) f.location = prev.location;
  }
  return {
    id: uid(),
    organization,
    title,
    location: f.location,
    date: f.date,
    bullets: [...more, ...long, ...extra, ...e.bullets].join("\n"),
  };
}

function toEducation(e: RawEntry): EducationItem {
  // Institution / degree live in the first two lines; anything after is a detail (thesis, advisor, honors…)
  const f = analyse(e.headers.slice(0, 2));
  const texts = [...f.texts];
  const later = e.headers.slice(2).map(text);
  const pick = (re: RegExp) => {
    const i = texts.findIndex((t) => re.test(t));
    return i === -1 ? "" : texts.splice(i, 1)[0];
  };
  const institution = pick(INSTITUTION_RE) || texts.shift() || "";
  const degree = pick(DEGREE_RE) || texts.shift() || "";
  return {
    id: uid(),
    institution,
    degree,
    location: f.location,
    date: f.date,
    details: [...texts, ...later, ...e.bullets].join("\n"),
  };
}

function toList(lines: CvLine[]): ListItem[] {
  const items: (ListItem & { x: number })[] = [];
  let prev: CvLine | undefined;
  for (const line of lines) {
    const last = items[items.length - 1];
    const endsEntry = !!last && /(?:[.)\]"”]|https?:\/\/\S+|doi\.org\/\S+)$/.test(last.text) && /^[A-Z]/.test(line.segments[0]);
    const cont =
      last &&
      !endsEntry &&
      !line.bullet &&
      !line.gapBefore &&
      (/^[a-z(,;&]/.test(line.segments[0]) || line.x > last.x + 4 || (wasWrapped(prev) && !last.date) || (!!last.date === false && /^[\d:.,;–-]+\.?$/.test(text(line))));
    prev = line;
    const dateSeg = line.segments.length > 1 ? line.segments.find(isDate) : undefined;
    const body = line.segments.filter((s) => s !== dateSeg).join(" ");
    if (cont) {
      last.text += " " + body;
      if (dateSeg && !last.date) last.date = dateSeg;
    } else if (!dateSeg && line.segments.length > 1 && line.segments.every((s) => s.split(/\s+/).length <= 10)) {
      // Two-column lists ("Research interests" laid out side by side) → one item per column
      for (const seg of line.segments) items.push({ id: uid(), text: seg, date: "", x: line.x });
    } else {
      items.push({ id: uid(), text: body, date: dateSeg ?? "", x: line.x });
    }
  }
  return items.map(({ id, text, date }) => {
    if (date) return { id, text, date };
    // Short entries like "Detur Book Prize, 2024" → move the year into the date column
    const d = text.length < 120 ? takeDate(text) : { date: "", rest: text };
    return d.date && d.rest ? { id, text: d.rest, date: d.date } : { id, text, date: "" };
  });
}

function toSkills(lines: CvLine[]): SkillItem[] {
  const out: SkillItem[] = [];
  for (const line of lines) {
    const t = text(line);
    const m = t.match(/^([^:]{1,40}):\s*(.+)$/);
    if (m) out.push({ id: uid(), label: m[1].trim(), value: m[2].trim() });
    else if (out.length && (/^[a-z(,;&]/.test(t) || /[•,;/&-]$/.test(out[out.length - 1].value))) out[out.length - 1].value += " " + t;
    else out.push({ id: uid(), label: "", value: t });
  }
  return out;
}

/* ───────────────────────── header ───────────────────────── */

function parseHeader(lines: CvLine[]): { personal: PersonalInfo; leftover: string[] } {
  const personal: PersonalInfo = { fullName: "", pronouns: "", headline: "", email: "", phone: "", location: "", website: "", linkedin: "" };
  const leftover: string[] = [];
  if (!lines.length) return { personal, leftover };

  // Name: the biggest text near the top
  const top = lines.slice(0, 4);
  const nameLine = top.reduce((a, b) => (b.size > a.size + 0.5 ? b : a), top[0]);
  let name = text(nameLine);
  const pr = name.match(PRONOUN_RE);
  if (pr) {
    personal.pronouns = pr[0].replace(/[()]/g, "");
    name = name.replace(pr[0], "").trim();
  }
  name = name.replace(/\s*[|•,]\s*$/, "");
  // "ELLEN R. JOSEPH" → "Ellen R. Joseph" (templates that want capitals add them back)
  if (name === name.toUpperCase()) name = name.toLowerCase().replace(/(^|[\s.'’-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
  personal.fullName = name;

  for (const line of lines) {
    if (line === nameLine) continue;
    let t = line.segments.join(" | ");
    const grab = (re: RegExp, key: keyof PersonalInfo) => {
      const m = t.match(re);
      if (m && !personal[key]) {
        personal[key] = m[0].trim().replace(/[()]/g, (c) => (key === "phone" ? c : ""));
        t = t.replace(m[0], " | ");
      }
    };
    grab(EMAIL_RE, "email");
    grab(LINKEDIN_RE, "linkedin");
    grab(PHONE_RE, "phone");
    grab(URL_RE, "website");
    grab(PRONOUN_RE, "pronouns");
    const chunks = t
      .split(/\s*[|•·●▪]\s*|\s{3,}/)
      .map((c) => c.replace(/^[\s,;:-]+|[\s,;:-]+$/g, ""))
      .filter((c) => c && !/^(?:orcid(?: id)?|email|phone|tel|mobile|linkedin|website)$/i.test(c));
    for (const c of chunks) {
      if (c.split(/\s+/).length > 14) leftover.push(c);
      else if (!personal.location && (isLocation(c) || /\d{5}|\b(?:street|st\.|avenue|ave|road|rd\.|hall|house|apt)\b/i.test(c)) && !/department|university/i.test(c))
        personal.location = c;
      else if (!personal.headline) personal.headline = c;
      else if (!personal.location) personal.location = c;
      else leftover.push(c);
    }
  }
  return { personal, leftover };
}

/* ───────────────────────── main ───────────────────────── */

export interface ImportSummary {
  sections: { title: string; type: SectionType; count: number }[];
  name: string;
  lineCount: number;
}

interface Block {
  title: string;
  type: SectionType;
  heading?: CvLine;
  lines: CvLine[];
}

/** Clean page furniture and split the CV into header lines + one block per section heading. */
function splitBlocks(rawLines: CvLine[]): { headerLines: CvLine[]; preambleLines: CvLine[]; blocks: Block[] } {
  // Drop page furniture: page numbers and lines repeated on every page.
  const counts = new Map<string, number>();
  rawLines.forEach((l) => counts.set(text(l), (counts.get(text(l)) ?? 0) + 1));
  const nameText = rawLines[0] ? text(rawLines[0]).toLowerCase() : "";
  const lines = rawLines.filter((l, i) => {
    const t = text(l);
    // Running page headers: "Sabine Rose 2", "Magda Yulanovski, pg. 2"
    if (i > 2 && nameText.length > 3 && t.toLowerCase().startsWith(nameText) && t.length - nameText.length <= 10) return false;
    if (/^(?:page\s*)?\d+\s*(?:of\s*\d+)?$/i.test(t) || /,?\s*(?:pg|page)\.?\s*\d+$/i.test(t)) return false;
    // Long sentences repeated on most pages are headers/footers ("Confidential", disclaimers…)
    return i < 3 || (counts.get(t) ?? 0) < 3 || t.length < 40;
  });

  maxEnd = Math.max(0, ...lines.map((l) => l.end));
  // The first line is the name even if it is in capitals ("ELLEN R. JOSEPH")
  const firstHeading = lines.findIndex((l, i) => i > 0 && isHeading(l));
  const headerLines = lines.slice(0, firstHeading === -1 ? Math.min(4, lines.length) : firstHeading);
  const preambleLines: CvLine[] = [];

  const blocks: Block[] = [];
  const body = lines.slice(headerLines.length);
  let prevLine: CvLine | undefined;
  for (const line of body) {
    // The second half of a wrapped bullet is never a heading
    const h = prevLine?.bullet && wasWrapped(prevLine) && !line.gapBefore ? null : isHeading(line);
    prevLine = line;
    if (h) {
      const title = titleCase(line.segments[0].replace(/[:\s]+$/, ""));
      blocks.push({ title, type: h === "custom" ? "list" : h, heading: line, lines: [] });
    } else if (blocks.length) {
      blocks[blocks.length - 1].lines.push(line);
    } else {
      preambleLines.push(line);
    }
  }
  return { headerLines, preambleLines, blocks };
}

/**
 * Split a CV into pieces small enough for one reliable AI request each, cut at section
 * boundaries. The first piece carries the header (name, contact details).
 */
export function chunksForAi(rawLines: CvLine[], maxChars = 3500): { text: string; headings: string[] }[] {
  const { headerLines, blocks } = splitBlocks(rawLines);
  const fmt = (l: CvLine) => (l.bullet ? "• " : "") + l.segments.join(" | ");
  const chunks: { lines: string[]; headings: string[]; size: number }[] = [];
  // The header goes first; an unlabelled intro paragraph (a summary) is left out, like summary sections below
  let cur = { lines: headerLines.map(fmt), headings: [] as string[], size: 0 };
  cur.size = cur.lines.join("\n").length;
  for (const b of blocks) {
    if (b.type === "text") continue; // summary / profile / objective
    const blockLines = [...(b.heading ? [fmt(b.heading)] : []), ...b.lines.map(fmt)];
    const size = blockLines.join("\n").length;
    if (cur.size > 0 && cur.headings.length > 0 && cur.size + size > maxChars) {
      chunks.push(cur);
      cur = { lines: [], headings: [], size: 0 };
    }
    cur.lines.push(...blockLines);
    cur.headings.push(b.title);
    cur.size += size + 1;
  }
  if (cur.lines.length) chunks.push(cur);
  return chunks.map((c) => ({ text: c.lines.join("\n"), headings: c.headings }));
}

export function parseCv(rawLines: CvLine[], templateId: TemplateId, fileName: string): { resume: Resume; summary: ImportSummary } {
  const { headerLines, preambleLines, blocks } = splitBlocks(rawLines);
  const { personal } = parseHeader(headerLines.slice(0, 6));
  // Used only when the CV has no recognisable headings at all
  const body = [...preambleLines, ...blocks.flatMap((b) => b.lines)];

  // An unlabelled intro paragraph and summary / profile / objective sections are left out:
  // Harvard-style resumes and CVs don't have one.
  const sections: Section[] = [];

  for (const b of blocks) {
    if (!b.lines.length || b.type === "text") continue;
    const base = { id: uid(), title: b.title, visible: true };
    if (b.type === "education") sections.push({ ...base, type: "education", items: groupEntries(b.lines, true).map(toEducation) });
    else if (b.type === "experience") {
      const items: ExperienceItem[] = [];
      for (const e of groupEntries(b.lines, false)) items.push(toExperience(e, items[items.length - 1]));
      sections.push({ ...base, type: "experience", items });
    }
    else if (b.type === "skills") sections.push({ ...base, type: "skills", items: toSkills(b.lines) });
    else sections.push({ ...base, type: "list", items: toList(b.lines) });
  }

  if (!blocks.length && body.length) {
    sections.push({ id: uid(), type: "list", title: "Imported Content", visible: true, items: toList(body) });
  }

  const now = Date.now();
  const resume: Resume = {
    id: uid(),
    name: personal.fullName ? `${personal.fullName} (imported)` : fileName.replace(/\.[^.]+$/, ""),
    templateId,
    pageSize: "LETTER",
    personal,
    sections,
    createdAt: now,
    updatedAt: now,
    importedFrom: fileName,
  };

  return {
    resume,
    summary: {
      name: personal.fullName,
      lineCount: rawLines.length,
      sections: sections.map((s) => ({ title: s.title, type: s.type, count: s.type === "text" ? 1 : s.items.length })),
    },
  };
}
