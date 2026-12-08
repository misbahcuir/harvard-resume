export type TemplateId = "classic" | "scholar" | "garamond" | "academic" | "modern";
export type PageSize = "LETTER" | "A4";
/** How tightly the page is set: compact helps fit one page, roomy fills a short resume. */
export type Density = "compact" | "standard" | "roomy";

export interface PersonalInfo {
  fullName: string;
  pronouns: string;
  /** Optional line under the name, e.g. "Department of Government, Harvard University" */
  headline: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  linkedin: string;
}

export interface EducationItem {
  id: string;
  institution: string;
  location: string;
  degree: string;
  date: string;
  /** Grade / GPA / class, shown right-aligned under the date */
  grade?: string;
  /** One detail per line: thesis, GPA, coursework, honors… */
  details: string;
}

export interface ExperienceItem {
  id: string;
  organization: string;
  location: string;
  title: string;
  date: string;
  /** One bullet per line */
  bullets: string;
}

export interface ListItem {
  id: string;
  text: string;
  date: string;
}

export interface SkillItem {
  id: string;
  label: string;
  value: string;
}

interface SectionBase {
  id: string;
  title: string;
  visible: boolean;
}

export type Section =
  | (SectionBase & { type: "education"; items: EducationItem[] })
  | (SectionBase & { type: "experience"; items: ExperienceItem[] })
  | (SectionBase & { type: "list"; items: ListItem[] })
  | (SectionBase & { type: "skills"; items: SkillItem[] })
  | (SectionBase & { type: "text"; content: string });

export type SectionType = Section["type"];

export interface Resume {
  id: string;
  name: string;
  templateId: TemplateId;
  pageSize: PageSize;
  density?: Density;
  personal: PersonalInfo;
  sections: Section[];
  createdAt: number;
  updatedAt: number;
  /** Set when created from an uploaded CV; shows a "please review" banner until dismissed. */
  importedFrom?: string;
}
