"use client";

import { Document, Font, Page, StyleSheet, Text, View, pdf } from "@react-pdf/renderer";
import type { ReactNode } from "react";
import type { Resume, Section } from "../types";
import { styleFor, type FontKey, type TemplateStyle } from "../templates";
import { contactParts, parseRich, richLines, splitDegree, visibleSections, type RichLine } from "../resume-utils";

const FONT_FILES: Record<FontKey, { family: string; prefix: string }> = {
  carlito: { family: "Carlito", prefix: "carlito" },
  tinos: { family: "Tinos", prefix: "tinos" },
  garamond: { family: "EB Garamond", prefix: "eb-garamond" },
  arimo: { family: "Arimo", prefix: "arimo" },
};

let registered = false;
function registerFonts() {
  if (registered) return;
  const origin = window.location.origin;
  for (const { family, prefix } of Object.values(FONT_FILES)) {
    Font.register({
      family,
      fonts: [
        { src: `${origin}/fonts/${prefix}-latin-400-normal.woff`, fontWeight: 400 },
        { src: `${origin}/fonts/${prefix}-latin-400-italic.woff`, fontWeight: 400, fontStyle: "italic" },
        { src: `${origin}/fonts/${prefix}-latin-700-normal.woff`, fontWeight: 700 },
        { src: `${origin}/fonts/${prefix}-latin-700-italic.woff`, fontWeight: 700, fontStyle: "italic" },
      ],
    });
  }
  // Resumes should never hyphenate words.
  Font.registerHyphenationCallback((word) => [word]);
  registered = true;
}

const PT_PER_IN = 72;
const SHAPE_BULLETS = new Set(["●", "▪"]);

function makeStyles(t: TemplateStyle) {
  return StyleSheet.create({
    page: {
      paddingVertical: t.margin * PT_PER_IN,
      paddingHorizontal: t.margin * PT_PER_IN,
      fontFamily: FONT_FILES[t.font].family,
      fontSize: t.size,
      lineHeight: 1.22,
      color: "#000",
    },
    row: { flexDirection: "row", justifyContent: "space-between" },
    left: { flex: 1, paddingRight: 12 },
    right: { textAlign: "right" },
    bold: { fontWeight: 700 },
  });
}

function Rich({ text, bold }: { text: string; bold?: boolean }) {
  return (
    <>
      {parseRich(text).map((r, i) => (
        <Text
          key={i}
          style={{
            fontWeight: r.bold || bold ? 700 : 400,
            fontStyle: r.italic ? "italic" : "normal",
          }}
        >
          {r.text}
        </Text>
      ))}
    </>
  );
}

function ResumePdf({ resume }: { resume: Resume }) {
  const t = styleFor(resume);
  const s = makeStyles(t);
  const p = resume.personal;
  const contact = contactParts(p);

  const Row = ({ left, right }: { left: ReactNode; right?: string }) => (
    <View style={s.row}>
      <Text style={s.left}>{left}</Text>
      {right ? <Text style={s.right}>{right}</Text> : null}
    </View>
  );

  const BulletMark = () =>
    SHAPE_BULLETS.has(t.bullet) ? (
            // ● and ▪ aren't in the Latin font subsets, so draw them as shapes.
            <View style={{ width: 14, paddingTop: t.size * 0.42 }}>
              <View
                style={{
                  width: t.size * 0.36,
                  height: t.size * 0.36,
                  backgroundColor: "#000",
                  borderRadius: t.bullet === "●" ? t.size : 0,
                }}
              />
            </View>
    ) : (
      <Text style={{ width: 14 }}>{t.bullet}</Text>
    );

  /** Bullet and detail lines: justified text, optional right-hand column (date, grade, year). */
  const Lines = ({ items, lineIndent, forceBullets }: { items: RichLine[]; lineIndent: number; forceBullets: boolean }) => (
    <View style={{ marginTop: 1 }}>
      {items.map((l, i) => {
        const bullet = forceBullets || l.bullet;
        return (
          <View key={i} style={{ flexDirection: "row", paddingLeft: bullet ? bulletIndent : lineIndent }} wrap={false}>
            {bullet && <BulletMark />}
            <Text style={{ flex: 1, textAlign: "justify" }}>
              <Rich text={l.text} />
            </Text>
            {l.right ? <Text style={{ paddingLeft: 12, textAlign: "right" }}>{l.right}</Text> : null}
          </View>
        );
      })}
    </View>
  );

  const indent = t.indentDetails ? 18 : 0;
  const bulletIndent = t.indentDetails ? 18 : 10;

  const renderSection = (section: Section) => {
    const heading = (
      <Text
        style={{
          fontSize: t.heading.size,
          fontWeight: 700,
          textAlign: t.heading.align,
          textTransform: t.heading.uppercase ? "uppercase" : "none",
          borderBottomWidth: t.heading.rule ? 0.75 : 0,
          borderBottomColor: "#000",
          paddingBottom: t.heading.rule ? 1 : 0,
          marginBottom: t.heading.rule ? 5 : 4,
        }}
      >
        {section.title}
      </Text>
    );

    // Each entry is its own block, so the heading can be kept with the first one.
    let body: ReactNode[] = [];
    if (section.type === "education")
      body = section.items.map((e, i) => {
          const [lead, rest] = splitDegree(e.degree);
          const details = richLines(e.details);
          const grade = (e.grade ?? "").trim();
          if (grade && details[0] && !details[0].right) details[0] = { ...details[0], right: grade };
          else if (grade) details.unshift({ text: "", right: grade, bullet: false });
          return (
            <View key={e.id} style={{ marginTop: i ? t.entryGap : 0 }} wrap={false}>
              <Row left={<Text style={s.bold}>{e.institution}</Text>} right={e.location} />
              {(e.degree || e.date) && (
                <Row
                  left={
                    t.boldDegreeLead ? (
                      <>
                        <Text style={s.bold}>{lead}</Text>
                        <Text>{rest}</Text>
                      </>
                    ) : (
                      <Text style={t.titleWeight === "bold" ? s.bold : undefined}>{e.degree}</Text>
                    )
                  }
                  right={e.date}
                />
              )}
              {details.length > 0 && <Lines items={details} lineIndent={indent} forceBullets={t.detailsAsBullets} />}
            </View>
          );
        });

    if (section.type === "experience")
      body = section.items.map((e, i) => (
          <View key={e.id} style={{ marginTop: i ? t.entryGap : 0 }}>
            <View wrap={false} minPresenceAhead={14}>
              <Row left={<Text style={s.bold}>{e.organization}</Text>} right={e.location} />
              {(e.title || e.date) && (
                <Row left={<Text style={t.titleWeight === "bold" ? s.bold : undefined}>{e.title}</Text>} right={e.date} />
              )}
            </View>
            {richLines(e.bullets, true).length > 0 && <Lines items={richLines(e.bullets, true)} lineIndent={bulletIndent} forceBullets />}
          </View>
        ));

    if (section.type === "list")
      body = section.items.map((it, i) =>
          t.listAsBullets ? (
            <Lines key={it.id} items={[{ text: it.text, right: it.date, bullet: true }]} lineIndent={0} forceBullets />
          ) : (
            <View key={it.id} style={{ marginTop: i ? 3 : 0 }}>
              <Lines items={[{ text: it.text, right: it.date, bullet: false }]} lineIndent={0} forceBullets={false} />
            </View>
          ),
        );

    if (section.type === "skills")
      body = section.items.map((it) => (
          <Text key={it.id} style={{ textAlign: "justify" }}>
            {it.label ? <Text style={s.bold}>{it.label}: </Text> : null}
            <Rich text={it.value} />
          </Text>
        ));

    if (section.type === "text")
      body = [
        <Text key="text" style={{ textAlign: "justify" }}>
          <Rich text={section.content} />
        </Text>,
      ];

    return (
      <View key={section.id} style={{ marginTop: t.sectionGap }}>
        {/* Never leave a heading alone at the bottom of a page */}
        <View wrap={false}>
          {heading}
          {body[0]}
        </View>
        {body.slice(1)}
      </View>
    );
  };

  return (
    <Document title={`${p.fullName || "Resume"}`} author={p.fullName} creator="Harvard-Style Resume Builder">
      <Page size={resume.pageSize} style={s.page}>
        <View style={{ textAlign: t.nameAlign, marginBottom: t.sectionGap * 0.6 }}>
          <Text
            style={{
              fontSize: t.nameSize,
              fontWeight: 700,
              textTransform: t.nameUppercase ? "uppercase" : "none",
              lineHeight: 1.15,
              paddingBottom: t.ruleUnderName ? 3 : 0,
              borderBottomWidth: t.ruleUnderName ? 1 : 0,
              borderBottomColor: "#000",
              marginBottom: t.ruleUnderName ? 4 : 2,
            }}
          >
            {p.fullName || "Your Name"}
            {p.pronouns ? (
              <Text style={{ fontSize: t.size - 1, fontWeight: 400, textTransform: "none" }}> ({p.pronouns})</Text>
            ) : null}
          </Text>
          {p.headline ? <Text>{p.headline}</Text> : null}
          {contact.length > 0 ? <Text>{contact.join(t.contactSeparator)}</Text> : null}
        </View>
        {visibleSections(resume).map(renderSection)}
      </Page>
    </Document>
  );
}

export async function resumeToPdfBlob(resume: Resume): Promise<Blob> {
  registerFonts();
  return pdf(<ResumePdf resume={resume} />).toBlob();
}

/** Page count of the PDF this resume would download as (the same renderer, so it always matches). */
export async function countPdfPages(resume: Resume): Promise<number> {
  const blob = await resumeToPdfBlob(resume);
  const text = await blob.text();
  // Page objects are written uncompressed as "/Type /Page" (the page tree is "/Type /Pages")
  return Math.max(1, (text.match(/\/Type \/Page\b/g) ?? []).length);
}
