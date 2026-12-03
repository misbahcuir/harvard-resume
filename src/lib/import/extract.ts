"use client";

/** One visual line of the uploaded CV. */
export interface CvLine {
  /** Text segments separated by large horizontal gaps or tabs (e.g. "Harvard University" | "Cambridge, MA"). */
  segments: string[];
  /** Line starts with a bullet glyph (or was a list item in Word). */
  bullet: boolean;
  /** Left x position in pt (PDF only; Word lines use 0 or the list indent). */
  x: number;
  /** Font size in pt (PDF only). */
  size: number;
  /** Right edge of the line's text in pt (PDF only, 0 otherwise). Used to detect wrapped lines. */
  end: number;
  /** Large vertical gap before this line. */
  gapBefore: boolean;
}

const BULLET_RE = /^\s*[•●▪■◦○∙·‣⁃\-–—−‒*➢➤►▶◆◇❖✦✓✔]\s*/;
// Private-use glyphs (e.g. Wingdings/Symbol bullets extracted from Word PDFs)
const PUA_RE = /^[-]\s*/;

function normalise(segments: string[], meta: Omit<CvLine, "segments" | "bullet">): CvLine | null {
  let segs = segments.map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean);
  if (!segs.length) return null;
  let bullet = false;
  if (BULLET_RE.test(segs[0]) || PUA_RE.test(segs[0])) {
    // "-" only counts as a bullet when followed by text (not "-2020")
    const stripped = segs[0].replace(PUA_RE, "").replace(BULLET_RE, "");
    if (!/^\d/.test(stripped) || /^[•●▪■◦○]/.test(segs[0])) {
      bullet = true;
      segs[0] = stripped;
      segs = segs.filter(Boolean);
      if (!segs.length) return null;
    }
  }
  return { segments: segs, bullet, ...meta };
}

export async function extractLines(file: File): Promise<CvLine[]> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf") || file.type === "application/pdf") return extractPdf(file);
  if (name.endsWith(".docx")) return extractDocx(file);
  if (name.endsWith(".txt") || file.type.startsWith("text/")) return extractText(await file.text());
  throw new Error("unsupported");
}

async function extractPdf(file: File): Promise<CvLine[]> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const out: CvLine[] = [];

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    type Item = { str: string; x: number; y: number; w: number; h: number };
    const items: Item[] = [];
    for (const it of content.items) {
      if (!("str" in it) || !it.str.trim()) continue;
      items.push({ str: it.str, x: it.transform[4], y: it.transform[5], w: it.width, h: Math.abs(it.transform[3]) || it.height });
    }
    // Group into rows by baseline (tolerance scales with font size)
    items.sort((a, b) => b.y - a.y || a.x - b.x);
    const rows: Item[][] = [];
    for (const it of items) {
      const row = rows.find((r) => Math.abs(r[0].y - it.y) <= Math.max(2, r[0].h * 0.35));
      if (row) row.push(it);
      else rows.push([it]);
    }
    rows.sort((a, b) => b[0].y - a[0].y);

    let prevY: number | null = null;
    let prevH = 10;
    for (const row of rows) {
      row.sort((a, b) => a.x - b.x);
      const segments: string[] = [];
      let cur = "";
      let lastEnd = -Infinity;
      for (const it of row) {
        const gap = it.x - lastEnd;
        if (cur && gap > Math.max(18, it.h * 2)) {
          segments.push(cur);
          cur = it.str;
        } else {
          const needsSpace = cur && gap > it.h * 0.15 && !cur.endsWith(" ") && !it.str.startsWith(" ");
          cur += (needsSpace ? " " : "") + it.str;
        }
        lastEnd = it.x + it.w;
      }
      if (cur) segments.push(cur);
      const y = row[0].y;
      const size = Math.max(...row.map((r) => r.h));
      const gapBefore = prevY !== null && prevY - y > prevH * 1.9;
      const end = Math.max(...row.map((r) => r.x + r.w));
      const line = normalise(segments, { x: row[0].x, size, gapBefore, end });
      if (line) out.push(line);
      prevY = y;
      prevH = size;
    }
  }
  return out;
}

async function extractDocx(file: File): Promise<CvLine[]> {
  const mammoth = (await import("mammoth")).default;
  const { value: html } = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
  const dom = new DOMParser().parseFromString(html, "text/html");
  const out: CvLine[] = [];
  let prevEmpty = false;
  dom.body.querySelectorAll("p, li, h1, h2, h3, h4, h5, h6, td").forEach((el) => {
    // Skip containers whose children are handled separately (e.g. li > p, td > p)
    if (el.querySelector("p, li")) return;
    const text = el.textContent ?? "";
    if (!text.trim()) {
      prevEmpty = true;
      return;
    }
    const isLi = el.tagName === "LI";
    const isHeading = /^H\d$/.test(el.tagName);
    const segments = text.split(/\t+| {4,}/);
    const line = normalise(segments, { x: isLi ? 18 : 0, size: isHeading ? 14 : 11, gapBefore: prevEmpty, end: 0 });
    if (line) {
      if (isLi) line.bullet = true;
      out.push(line);
    }
    prevEmpty = false;
  });
  return out;
}

function extractText(text: string): CvLine[] {
  const out: CvLine[] = [];
  let prevEmpty = false;
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim()) {
      prevEmpty = true;
      continue;
    }
    const line = normalise(raw.split(/\t+| {4,}/), { x: raw.search(/\S/) * 4, size: 11, gapBefore: prevEmpty, end: 0 });
    if (line) out.push(line);
    prevEmpty = false;
  }
  return out;
}

/** Plain-text form of the extracted lines, sent to the optional AI step. */
export function linesToText(lines: CvLine[]): string {
  return lines.map((l) => (l.bullet ? "• " : "") + l.segments.join(" | ")).join("\n");
}
