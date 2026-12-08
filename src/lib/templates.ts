import type { Density, Resume, TemplateId } from "./types";

export type FontKey = "carlito" | "tinos" | "garamond" | "arimo";

export interface TemplateStyle {
  id: TemplateId;
  name: string;
  description: string;
  /** Font used in preview + PDF (metric-compatible open fonts) */
  font: FontKey;
  /** Font name written into the .docx (what Word users have installed) */
  docxFont: string;
  /** Base body size in pt */
  size: number;
  nameSize: number;
  nameUppercase: boolean;
  nameAlign: "center" | "left";
  /** Horizontal rule drawn under the name */
  ruleUnderName: boolean;
  contactSeparator: string;
  heading: {
    align: "center" | "left";
    uppercase: boolean;
    /** Rule under the heading spanning the page */
    rule: boolean;
    size: number;
  };
  /** Style of the role / degree line */
  titleWeight: "bold" | "normal";
  /** Bold the degree text before the first comma (e.g. "PhD, History") */
  boldDegreeLead: boolean;
  bullet: string;
  /** Education details: plain lines or bullets */
  detailsAsBullets: boolean;
  /** Indent education details & bullets more (academic style) */
  indentDetails: boolean;
  /** List sections (publications, awards) shown as bullets */
  listAsBullets: boolean;
  /** Margin in inches */
  margin: number;
  /** Gap before a section, pt */
  sectionGap: number;
  /** Gap between entries, pt */
  entryGap: number;
}

export const TEMPLATES: Record<TemplateId, TemplateStyle> = {
  classic: {
    id: "classic",
    name: "Classic",
    description: "The standard Harvard College resume: centered headings, rule under the name, round bullets.",
    font: "carlito",
    docxFont: "Calibri",
    size: 10.5,
    nameSize: 12,
    nameUppercase: false,
    nameAlign: "center",
    ruleUnderName: true,
    contactSeparator: " • ",
    heading: { align: "center", uppercase: false, rule: false, size: 11 },
    titleWeight: "bold",
    boldDegreeLead: false,
    bullet: "●",
    detailsAsBullets: false,
    indentDetails: false,
    listAsBullets: false,
    margin: 0.7,
    sectionGap: 10,
    entryGap: 7,
  },
  scholar: {
    id: "scholar",
    name: "Scholar",
    description: "Traditional humanities CV in Times with centered, capitalized section headings.",
    font: "tinos",
    docxFont: "Times New Roman",
    size: 11,
    nameSize: 16,
    nameUppercase: true,
    nameAlign: "center",
    ruleUnderName: false,
    contactSeparator: " | ",
    heading: { align: "center", uppercase: true, rule: false, size: 11 },
    titleWeight: "normal",
    boldDegreeLead: true,
    bullet: "-",
    detailsAsBullets: false,
    indentDetails: false,
    listAsBullets: false,
    margin: 1,
    sectionGap: 12,
    entryGap: 6,
  },
  garamond: {
    id: "garamond",
    name: "Garamond",
    description: "Elegant social-science CV: Garamond, underlined headings with a full-width rule.",
    font: "garamond",
    docxFont: "Garamond",
    size: 11.5,
    nameSize: 19,
    nameUppercase: false,
    nameAlign: "center",
    ruleUnderName: false,
    contactSeparator: ", ",
    heading: { align: "left", uppercase: true, rule: true, size: 12 },
    titleWeight: "bold",
    boldDegreeLead: false,
    bullet: "▪",
    detailsAsBullets: true,
    indentDetails: false,
    listAsBullets: true,
    margin: 1,
    sectionGap: 12,
    entryGap: 6,
  },
  academic: {
    id: "academic",
    name: "Academic",
    description: "Research-focused science CV with left-aligned headings and indented dash bullets.",
    font: "tinos",
    docxFont: "Times New Roman",
    size: 11,
    nameSize: 15,
    nameUppercase: true,
    nameAlign: "center",
    ruleUnderName: false,
    contactSeparator: "     ",
    heading: { align: "left", uppercase: true, rule: false, size: 11 },
    titleWeight: "normal",
    boldDegreeLead: false,
    bullet: "–",
    detailsAsBullets: false,
    indentDetails: true,
    listAsBullets: false,
    margin: 1,
    sectionGap: 14,
    entryGap: 8,
  },
  modern: {
    id: "modern",
    name: "Modern",
    description: "Compact industry-ready layout in Arial with ruled headings and dense bullets.",
    font: "arimo",
    docxFont: "Arial",
    size: 10,
    nameSize: 15,
    nameUppercase: false,
    nameAlign: "center",
    ruleUnderName: false,
    contactSeparator: " • ",
    heading: { align: "left", uppercase: true, rule: true, size: 11 },
    titleWeight: "bold",
    boldDegreeLead: true,
    bullet: "•",
    detailsAsBullets: false,
    indentDetails: true,
    listAsBullets: false,
    margin: 0.7,
    sectionGap: 10,
    entryGap: 6,
  },
};

export const TEMPLATE_LIST = Object.values(TEMPLATES);

/** CSS font stacks for the HTML preview */
export const CSS_FONTS: Record<FontKey, string> = {
  carlito: "'Carlito', Calibri, sans-serif",
  tinos: "'Tinos', 'Times New Roman', Times, serif",
  garamond: "'EB Garamond', Garamond, serif",
  arimo: "'Arimo', Arial, Helvetica, sans-serif",
};

export const PAGE_DIMENSIONS = {
  LETTER: { width: 8.5, height: 11 },
  A4: { width: 8.27, height: 11.69 },
} as const;

const DENSITY: Record<Density, { size: number; gap: number; margin: number }> = {
  compact: { size: -0.5, gap: 0.7, margin: -0.15 },
  standard: { size: 0, gap: 1, margin: 0 },
  roomy: { size: 0.5, gap: 1.3, margin: 0 },
};

/** The template's style adjusted for the resume's spacing setting. Used by preview, PDF and Word alike. */
export function styleFor(resume: Pick<Resume, "templateId" | "density">): TemplateStyle {
  const t = TEMPLATES[resume.templateId];
  const d = DENSITY[resume.density ?? "standard"];
  if (d.size === 0 && d.gap === 1 && d.margin === 0) return t;
  return {
    ...t,
    size: t.size + d.size,
    nameSize: t.nameSize + d.size * 2,
    heading: { ...t.heading, size: t.heading.size + d.size },
    sectionGap: Math.round(t.sectionGap * d.gap * 10) / 10,
    entryGap: Math.round(t.entryGap * d.gap * 10) / 10,
    margin: Math.max(0.5, t.margin + d.margin),
  };
}
