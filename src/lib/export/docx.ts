"use client";

import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  Tab,
  TabStopType,
  TextRun,
  type IParagraphOptions,
} from "docx";
import type { Resume, Section } from "../types";
import { PAGE_DIMENSIONS, TEMPLATES, type TemplateStyle } from "../templates";
import { contactParts, parseRich, richLines, splitDegree, visibleSections, type RichLine } from "../resume-utils";

const TWIP = 1440; // twips per inch
const pt = (n: number) => Math.round(n * 20); // points → twips (spacing)

export async function resumeToDocxBlob(resume: Resume): Promise<Blob> {
  const t = TEMPLATES[resume.templateId];
  const page = PAGE_DIMENSIONS[resume.pageSize];
  const contentWidth = Math.round((page.width - 2 * t.margin) * TWIP);
  const size = Math.round(t.size * 2); // half-points
  const font = t.docxFont;
  const right = [{ type: TabStopType.RIGHT, position: contentWidth }];
  const indent = t.indentDetails ? pt(18) : 0;
  const bulletIndent = t.indentDetails ? pt(18) : pt(10);
  const hanging = pt(14);

  const run = (text: string, o: { bold?: boolean; italics?: boolean; size?: number } = {}) =>
    new TextRun({ text, font, size: o.size ?? size, bold: o.bold, italics: o.italics });
  /** A real <w:tab/> (a "\t" inside text is not reliably honoured). */
  const tab = () => new TextRun({ children: [new Tab()], font, size });

  const rich = (text: string, bold = false) =>
    parseRich(text).map((r) => run(r.text, { bold: r.bold || bold, italics: r.italic }));

  const para = (opts: IParagraphOptions) => new Paragraph({ spacing: { after: 0, line: 264 }, ...opts });

  /** Left text, right-aligned text via a right tab stop. */
  const row = (left: TextRun[], rightText?: string, extra: Partial<IParagraphOptions> = {}) =>
    para({
      tabStops: right,
      children: rightText ? [...left, tab(), run(rightText)] : left,
      ...extra,
    });

  // Justify body text; lines with a right-hand column stay left-aligned so the tab stop works.
  const bullet = (text: string, rightText?: string) =>
    para({
      indent: { left: bulletIndent + hanging, hanging },
      tabStops: rightText ? [{ type: TabStopType.LEFT, position: bulletIndent + hanging }, ...right] : undefined,
      alignment: rightText ? AlignmentType.LEFT : AlignmentType.JUSTIFIED,
      keepLines: true,
      children: [
        run(t.bullet, { size: t.bullet === "●" ? size - 6 : size }),
        tab(),
        ...rich(text),
        ...(rightText ? [tab(), run(rightText)] : []),
      ],
    });

  /** A detail / bullet line from richLines(): bullet or plain, with optional right-aligned text. */
  const line = (l: RichLine, forceBullet: boolean) =>
    forceBullet || l.bullet
      ? bullet(l.text, l.right || undefined)
      : l.right
        ? para({ indent: { left: indent }, tabStops: right, children: [...rich(l.text), tab(), run(l.right)] })
        : para({ indent: { left: indent }, alignment: AlignmentType.JUSTIFIED, children: rich(l.text) });

  const children: Paragraph[] = [];
  const p = resume.personal;

  // Header
  children.push(
    para({
      alignment: t.nameAlign === "center" ? AlignmentType.CENTER : AlignmentType.LEFT,
      border: t.ruleUnderName ? { bottom: { style: BorderStyle.SINGLE, size: 8, color: "000000", space: 3 } } : undefined,
      spacing: { after: pt(t.ruleUnderName ? 4 : 2) },
      children: [
        run(t.nameUppercase ? (p.fullName || "Your Name").toUpperCase() : p.fullName || "Your Name", {
          bold: true,
          size: Math.round(t.nameSize * 2),
        }),
        ...(p.pronouns ? [run(` (${p.pronouns})`, { size: size - 2 })] : []),
      ],
    }),
  );
  if (p.headline) children.push(para({ alignment: AlignmentType.CENTER, children: [run(p.headline)] }));
  const contact = contactParts(p);
  if (contact.length) children.push(para({ alignment: AlignmentType.CENTER, children: [run(contact.join(t.contactSeparator))] }));

  for (const s of visibleSections(resume)) children.push(...section(s, t));

  function section(s: Section, t: TemplateStyle): Paragraph[] {
    const out: Paragraph[] = [];
    out.push(
      para({
        alignment: t.heading.align === "center" ? AlignmentType.CENTER : AlignmentType.LEFT,
        spacing: { before: pt(t.sectionGap), after: pt(t.heading.rule ? 5 : 4) },
        border: t.heading.rule ? { bottom: { style: BorderStyle.SINGLE, size: 6, color: "000000", space: 1 } } : undefined,
        keepNext: true,
        children: [run(t.heading.uppercase ? s.title.toUpperCase() : s.title, { bold: true, size: Math.round(t.heading.size * 2) })],
      }),
    );
    const gap = (i: number) => ({ spacing: { before: i ? pt(t.entryGap) : 0, after: 0, line: 264 } });

    if (s.type === "education") {
      s.items.forEach((e, i) => {
        out.push(row([run(e.institution, { bold: true })], e.location, { ...gap(i), keepNext: true }));
        if (e.degree || e.date) {
          const [lead, rest] = splitDegree(e.degree);
          const left = t.boldDegreeLead
            ? [run(lead, { bold: true }), run(rest)]
            : [run(e.degree, { bold: t.titleWeight === "bold" })];
          out.push(row(left, e.date, { keepNext: true }));
        }
        const details = richLines(e.details);
        const grade = (e.grade ?? "").trim();
        if (grade && details[0] && !details[0].right) details[0] = { ...details[0], right: grade };
        else if (grade) details.unshift({ text: "", right: grade, bullet: false });
        for (const d of details) out.push(line(d, t.detailsAsBullets));
      });
    }

    if (s.type === "experience") {
      s.items.forEach((e, i) => {
        out.push(row([run(e.organization, { bold: true })], e.location, { ...gap(i), keepNext: true }));
        if (e.title || e.date) out.push(row([run(e.title, { bold: t.titleWeight === "bold" })], e.date, { keepNext: true }));
        for (const b of richLines(e.bullets, true)) out.push(line(b, true));
      });
    }

    if (s.type === "list") {
      s.items.forEach((it, i) => {
        if (t.listAsBullets) out.push(bullet(it.text, it.date));
        else out.push(row(rich(it.text), it.date, { spacing: { before: i ? pt(3) : 0, after: 0, line: 264 } }));
      });
    }

    if (s.type === "skills") {
      for (const it of s.items) {
        out.push(para({ alignment: AlignmentType.JUSTIFIED, children: [...(it.label ? [run(`${it.label}: `, { bold: true })] : []), ...rich(it.value)] }));
      }
    }

    if (s.type === "text") out.push(para({ alignment: AlignmentType.JUSTIFIED, children: rich(s.content) }));

    return out;
  }

  const doc = new Document({
    creator: "Harvard-Style Resume Builder",
    title: p.fullName || "Resume",
    styles: { default: { document: { run: { font, size } } } },
    sections: [
      {
        properties: {
          page: {
            size: { width: Math.round(page.width * TWIP), height: Math.round(page.height * TWIP) },
            margin: {
              top: Math.round(t.margin * TWIP),
              bottom: Math.round(t.margin * TWIP),
              left: Math.round(t.margin * TWIP),
              right: Math.round(t.margin * TWIP),
            },
          },
        },
        children,
      },
    ],
  });
  return Packer.toBlob(doc);
}
