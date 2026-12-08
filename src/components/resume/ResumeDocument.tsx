import type { CSSProperties, ReactNode } from "react";
import type { Resume, Section } from "@/lib/types";
import { CSS_FONTS, PAGE_DIMENSIONS, styleFor, type TemplateStyle } from "@/lib/templates";
import { contactParts, parseRich, richLines, splitDegree, visibleSections, type RichLine } from "@/lib/resume-utils";

/**
 * HTML rendering of a resume at true physical size (inches / points).
 * Mirrors the PDF and DOCX renderers so the preview matches the downloads.
 */
export function ResumeDocument({ resume, showPageBreaks = false }: { resume: Resume; showPageBreaks?: boolean }) {
  const t = styleFor(resume);
  const page = PAGE_DIMENSIONS[resume.pageSize];
  const p = resume.personal;
  const contact = contactParts(p);

  const pageStyle: CSSProperties = {
    width: `${page.width}in`,
    minHeight: `${page.height}in`,
    padding: `${t.margin}in`,
    fontFamily: CSS_FONTS[t.font],
    fontSize: `${t.size}pt`,
    lineHeight: 1.22,
    color: "#000",
    background: "#fff",
    boxSizing: "border-box",
    position: "relative",
    backgroundImage: showPageBreaks
      ? `repeating-linear-gradient(to bottom, transparent 0, transparent calc(${page.height}in - 1px), #e11d48 calc(${page.height}in - 1px), #e11d48 ${page.height}in)`
      : undefined,
  };

  return (
    <div style={pageStyle} className="resume-sheet">
      <header data-u style={{ textAlign: t.nameAlign, marginBottom: `${t.sectionGap * 0.6}pt` }}>
        <div
          style={{
            fontSize: `${t.nameSize}pt`,
            fontWeight: 700,
            textTransform: t.nameUppercase ? "uppercase" : "none",
            lineHeight: 1.15,
            paddingBottom: t.ruleUnderName ? "3pt" : 0,
            borderBottom: t.ruleUnderName ? "1pt solid #000" : undefined,
            marginBottom: t.ruleUnderName ? "4pt" : "2pt",
          }}
        >
          {p.fullName || "Your Name"}
          {p.pronouns && (
            <span style={{ fontSize: `${t.size - 1}pt`, fontWeight: 400, textTransform: "none" }}> ({p.pronouns})</span>
          )}
        </div>
        {p.headline && <div>{p.headline}</div>}
        {contact.length > 0 && <div style={{ whiteSpace: "pre-wrap" }}>{contact.join(t.contactSeparator)}</div>}
      </header>

      {visibleSections(resume).map((s) => (
        <SectionBlock key={s.id} section={s} t={t} />
      ))}
    </div>
  );
}

function Rich({ text }: { text: string }) {
  return (
    <>
      {parseRich(text).map((r, i) => (
        <span key={i} style={{ fontWeight: r.bold ? 700 : undefined, fontStyle: r.italic ? "italic" : undefined }}>
          {r.text}
        </span>
      ))}
    </>
  );
}

function Row({ left, right }: { left: ReactNode; right?: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: "12pt", alignItems: "baseline" }}>
      <div style={{ flex: 1, minWidth: 0 }}>{left}</div>
      {right ? <div style={{ textAlign: "right", whiteSpace: "nowrap" }}>{right}</div> : null}
    </div>
  );
}

/** Space the PDF keeps after an entry's header before allowing a page break (14pt). */
const AHEAD_PX = Math.round((14 * 96) / 72);

const RIGHT: CSSProperties = { textAlign: "right", whiteSpace: "nowrap", paddingLeft: "12pt" };

/** Bullet and detail lines: justified text, optional right-hand column (date, grade, year). */
function Lines({ items, t, indent, bulletIndent, forceBullets }: { items: RichLine[]; t: TemplateStyle; indent: number; bulletIndent: number; forceBullets: boolean }) {
  return (
    <div style={{ marginTop: "1pt" }}>
      {items.map((l, i) => {
        const bullet = forceBullets || l.bullet;
        return (
          <div key={i} data-u style={{ display: "flex", alignItems: "baseline", paddingLeft: `${bullet ? bulletIndent : indent}pt` }}>
            {bullet && (
              <span style={{ width: "14pt", flexShrink: 0, fontSize: t.bullet === "●" ? `${t.size - 3}pt` : undefined, lineHeight: t.bullet === "●" ? 1.9 : undefined }}>
                {t.bullet}
              </span>
            )}
            <span style={{ flex: 1, minWidth: 0, textAlign: "justify" }}>
              <Rich text={l.text} />
            </span>
            {l.right && <span style={RIGHT}>{l.right}</span>}
          </div>
        );
      })}
    </div>
  );
}

function SectionBlock({ section, t }: { section: Section; t: TemplateStyle }) {
  const heading: CSSProperties = {
    fontSize: `${t.heading.size}pt`,
    fontWeight: 700,
    textAlign: t.heading.align,
    textTransform: t.heading.uppercase ? "uppercase" : "none",
    borderBottom: t.heading.rule ? "0.75pt solid #000" : undefined,
    paddingBottom: t.heading.rule ? "1pt" : 0,
    marginBottom: `${t.heading.rule ? 5 : 4}pt`,
  };
  const indent = t.indentDetails ? 18 : 0;
  const bulletIndent = t.indentDetails ? 18 : 10;

  const head = <div style={heading}>{section.title}</div>;
  let items: ReactNode[] = [];

  if (section.type === "education")
    items = section.items.map((e, i) => {
      const [lead, rest] = splitDegree(e.degree);
      const details = richLines(e.details);
      const grade = (e.grade ?? "").trim();
      // The grade sits on the right: beside the first detail line, or on its own line
      if (grade && details[0] && !details[0].right) details[0] = { ...details[0], right: grade };
      else if (grade) details.unshift({ text: "", right: grade, bullet: false });
      return (
        <div key={e.id} data-u style={{ marginTop: i ? `${t.entryGap}pt` : 0, breakInside: "avoid" }}>
          <Row left={<b>{e.institution}</b>} right={e.location} />
          {(e.degree || e.date) && (
            <Row
              left={
                t.boldDegreeLead ? (
                  <>
                    <b>{lead}</b>
                    {rest}
                  </>
                ) : t.titleWeight === "bold" ? (
                  <b>{e.degree}</b>
                ) : (
                  e.degree
                )
              }
              right={e.date}
            />
          )}
          {details.length > 0 && <Lines items={details} t={t} indent={indent} bulletIndent={bulletIndent} forceBullets={t.detailsAsBullets} />}
        </div>
      );
    });

  if (section.type === "experience")
    items = section.items.map((e, i) => (
      <div key={e.id} style={{ marginTop: i ? `${t.entryGap}pt` : 0 }}>
        {/* Organization and role stay together, with room for at least one line after them */}
        <div data-u data-ahead={AHEAD_PX}>
          <Row left={<b>{e.organization}</b>} right={e.location} />
          {(e.title || e.date) && <Row left={t.titleWeight === "bold" ? <b>{e.title}</b> : e.title} right={e.date} />}
        </div>
        {richLines(e.bullets, true).length > 0 && <Lines items={richLines(e.bullets, true)} t={t} indent={bulletIndent} bulletIndent={bulletIndent} forceBullets />}
      </div>
    ));

  if (section.type === "list")
    items = t.listAsBullets
      ? section.items.map((it) => <Lines key={it.id} items={[{ text: it.text, right: it.date, bullet: true }]} t={t} indent={0} bulletIndent={bulletIndent} forceBullets />)
      : section.items.map((it, i) => (
          <div key={it.id} style={{ marginTop: i ? "3pt" : 0 }}>
            <Lines items={[{ text: it.text, right: it.date, bullet: false }]} t={t} indent={0} bulletIndent={bulletIndent} forceBullets={false} />
          </div>
        ));

  if (section.type === "skills")
    items = section.items.map((it) => (
      <div key={it.id} data-u style={{ textAlign: "justify" }}>
        {it.label && <b>{it.label}: </b>}
        <Rich text={it.value} />
      </div>
    ));

  if (section.type === "text")
    items = [
      <div key="text" style={{ textAlign: "justify" }}>
        <Rich text={section.content} />
      </div>,
    ];

  return (
    <section style={{ marginTop: `${t.sectionGap}pt` }}>
      {/* Never leave a heading alone at the bottom of a page: it moves with its first entry (same as the PDF) */}
      <div data-u>
        {head}
        {items[0]}
      </div>
      {items.slice(1)}
    </section>
  );
}
