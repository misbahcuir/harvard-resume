import type { Resume, Section, SectionType, TemplateId } from "./types";
import { uid, uid as makeId } from "./resume-utils";

export interface SectionPreset {
  key: string;
  title: string;
  type: SectionType;
  hint: string;
}

export const SECTION_PRESETS: SectionPreset[] = [
  { key: "education", title: "Education", type: "education", hint: "Schools, degrees, thesis, coursework" },
  { key: "experience", title: "Experience", type: "experience", hint: "Jobs and internships with bullets" },
  { key: "research", title: "Research Experience", type: "experience", hint: "Labs, projects, advisors" },
  { key: "teaching", title: "Teaching Experience", type: "experience", hint: "Courses taught or assisted" },
  { key: "leadership", title: "Leadership & Activities", type: "experience", hint: "Clubs, volunteering, roles" },
  { key: "publications", title: "Publications", type: "list", hint: "Articles, chapters, books" },
  { key: "presentations", title: "Presentations", type: "list", hint: "Talks and conferences" },
  { key: "awards", title: "Awards & Honors", type: "list", hint: "Fellowships, grants, prizes with years" },
  { key: "skills", title: "Skills & Interests", type: "skills", hint: "Technical, languages, interests" },
  { key: "summary", title: "Summary", type: "text", hint: "A short paragraph" },
  { key: "custom-list", title: "Custom Section", type: "list", hint: "Any list of lines with dates" },
];

export function newSection(type: SectionType, title: string): Section {
  const base = { id: uid(), title, visible: true };
  switch (type) {
    case "education":
      return { ...base, type, items: [newEducation()] };
    case "experience":
      return { ...base, type, items: [newExperience()] };
    case "list":
      return { ...base, type, items: [newListItem()] };
    case "skills":
      return { ...base, type, items: [newSkill()] };
    case "text":
      return { ...base, type, content: "" };
  }
}

export const newEducation = () => ({ id: uid(), institution: "", location: "", degree: "", date: "", grade: "", details: "" });
export const newExperience = () => ({ id: uid(), organization: "", location: "", title: "", date: "", bullets: "" });
export const newListItem = () => ({ id: uid(), text: "", date: "" });
export const newSkill = () => ({ id: uid(), label: "", value: "" });

export function blankResume(templateId: TemplateId = "classic"): Resume {
  const now = Date.now();
  return {
    id: uid(),
    name: "Untitled resume",
    templateId,
    pageSize: "LETTER",
    personal: { fullName: "", pronouns: "", headline: "", email: "", phone: "", location: "", website: "", linkedin: "" },
    sections: [
      newSection("education", "Education"),
      newSection("experience", "Experience"),
      newSection("experience", "Leadership & Activities"),
      newSection("skills", "Skills & Interests"),
    ],
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Example resume. With `stable`, ids and timestamps are deterministic so it can be
 * prerendered (used for template previews that are never saved).
 */
export function sampleResume(templateId: TemplateId = "classic", { stable = false } = {}): Resume {
  let n = 0;
  const uid = stable ? () => `sample-${templateId}-${n++}` : makeId;
  const now = stable ? 0 : Date.now();
  return {
    id: uid(),
    name: "Sample resume",
    templateId,
    pageSize: "LETTER",
    personal: {
      fullName: "Jordan A. Rivera",
      pronouns: "",
      headline: "",
      email: "jrivera@college.example.edu",
      phone: "(617) 555-0142",
      location: "Cambridge, MA",
      website: "",
      linkedin: "linkedin.com/in/jordanrivera",
    },
    sections: [
      {
        id: uid(),
        type: "education",
        title: "Education",
        visible: true,
        items: [
          {
            id: uid(),
            institution: "Harvard University",
            location: "Cambridge, MA",
            degree: "A.B., Economics, Secondary in Computer Science",
            date: "May 2027",
            grade: "GPA 3.85 / 4.00",
            details:
              "**Thesis:** *Credit Access and Small Business Growth in Emerging Markets*\n**Relevant Coursework:** Econometrics, Data Structures, Behavioral Finance, Machine Learning\n**Honors:** John Harvard Scholar, Dean's List | 2024 – 2025",
          },
          {
            id: uid(),
            institution: "London School of Economics",
            location: "London, United Kingdom",
            degree: "Study Abroad, General Course in Economics",
            date: "Sep 2025 – Dec 2025",
            details: "",
          },
        ],
      },
      {
        id: uid(),
        type: "experience",
        title: "Experience",
        visible: true,
        items: [
          {
            id: uid(),
            organization: "Brightline Capital Partners",
            location: "New York, NY",
            title: "Investment Banking Summer Analyst",
            date: "Jun 2026 – Aug 2026",
            bullets:
              "Built three-statement financial models for 4 middle-market M&A transactions totaling $1.2B\nDrafted 30+ pages of pitch materials, including industry landscapes and comparable company analyses\nAutomated weekly pipeline reporting in Python, reducing preparation time by 6 hours per week",
          },
          {
            id: uid(),
            organization: "Harvard Kennedy School, Center for International Development",
            location: "Cambridge, MA",
            title: "Research Assistant",
            date: "Jan 2025 – May 2026",
            bullets:
              "Cleaned and analyzed survey data from 2,400 small firms using Stata and R\nCo-authored policy brief on microfinance regulation circulated to 12 ministries",
          },
        ],
      },
      {
        id: uid(),
        type: "experience",
        title: "Leadership & Activities",
        visible: true,
        items: [
          {
            id: uid(),
            organization: "Harvard Undergraduate Economics Association",
            location: "Cambridge, MA",
            title: "President",
            date: "Mar 2025 – Present",
            bullets: "Lead a 25-member board organizing speaker events for 600+ students\nGrew sponsorship revenue by 40% through new alumni partnerships",
          },
        ],
      },
      {
        id: uid(),
        type: "list",
        title: "Awards & Honors",
        visible: true,
        items: [
          { id: uid(), text: "John Harvard Scholar, awarded for academic achievement in the top 5% of class", date: "2025" },
          { id: uid(), text: "Detur Book Prize", date: "2024" },
        ],
      },
      {
        id: uid(),
        type: "skills",
        title: "Skills & Interests",
        visible: true,
        items: [
          { id: uid(), label: "Technical", value: "Python, R, Stata, SQL, Excel (advanced), Tableau" },
          { id: uid(), label: "Language", value: "Spanish (native), Portuguese (proficient)" },
          { id: uid(), label: "Interests", value: "Marathon running, Latin jazz piano, urban sketching" },
        ],
      },
    ],
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Example academic CV (fictional person) for the CV-style templates.
 * With `stable`, ids/timestamps are deterministic so it can be prerendered.
 */
export function academicSampleResume(templateId: TemplateId = "scholar", { stable = false } = {}): Resume {
  let n = 0;
  const uid = stable ? () => `acad-${templateId}-${n++}` : makeId;
  const now = stable ? 0 : Date.now();
  return {
    id: uid(),
    name: "Sample academic CV",
    templateId,
    pageSize: "LETTER",
    personal: {
      fullName: "Amara N. Okafor",
      pronouns: "she/her",
      headline: "Department of Government, Harvard University, Cambridge, MA 02138",
      email: "aokafor@g.example.edu",
      phone: "(617) 555-0188",
      location: "",
      website: "amaraokafor.example.com",
      linkedin: "",
    },
    sections: [
      {
        id: uid(),
        type: "education",
        title: "Education",
        visible: true,
        items: [
          {
            id: uid(),
            institution: "Harvard University",
            location: "Cambridge, MA",
            degree: "Ph.D., Government",
            date: "Expected May 2027",
            grade: "",
            details:
              "**Dissertation:** *Courts, Coalitions and Constitutional Change in West Africa*\nCommittee: Prof. Daniel Reyes (chair), Prof. Hannah Liu, Prof. Samuel Mensah\n**Fields:** Comparative Politics, Political Economy, Quantitative Methods",
          },
          {
            id: uid(),
            institution: "University of Oxford",
            location: "Oxford, United Kingdom",
            degree: "M.Phil., Politics (Comparative Government)",
            date: "June 2021",
            grade: "Distinction",
            details: "**Thesis:** *Judicial Independence after Democratic Transitions*",
          },
          {
            id: uid(),
            institution: "University of Lagos",
            location: "Lagos, Nigeria",
            degree: "B.Sc., Political Science",
            date: "July 2019",
            grade: "First Class Honours",
            details: "**Honors:** Valedictorian, Faculty of Social Sciences | 2019",
          },
        ],
      },
      {
        id: uid(),
        type: "list",
        title: "Fellowships and Grants",
        visible: true,
        items: [
          { id: uid(), text: "Dissertation Completion Fellowship, Harvard University", date: "2026 – 2027" },
          { id: uid(), text: "Weatherhead Center for International Affairs, Graduate Student Associate", date: "2024 – 2026" },
          { id: uid(), text: "Clarendon Scholarship, University of Oxford", date: "2019 – 2021" },
        ],
      },
      {
        id: uid(),
        type: "list",
        title: "Publications",
        visible: true,
        items: [
          { id: uid(), text: "Okafor, A. N. “Judges as Coalition Partners: Evidence from Ghana.” *Comparative Politics Review*, 58(2): 211–239.", date: "2025" },
          { id: uid(), text: "Okafor, A. N. and Reyes, D. “Measuring Court Independence with Text.” *Journal of Law and Courts*. Under review.", date: "" },
        ],
      },
      {
        id: uid(),
        type: "experience",
        title: "Teaching Experience",
        visible: true,
        items: [
          {
            id: uid(),
            organization: "Harvard University",
            location: "Cambridge, MA",
            title: "Teaching Fellow, Introduction to Comparative Politics",
            date: "Fall 2024",
            bullets: "Led two weekly sections of 18 students and graded all written work\nReceived the Derek Bok Center Certificate of Distinction in Teaching",
          },
        ],
      },
      {
        id: uid(),
        type: "list",
        title: "Presentations",
        visible: true,
        items: [
          { id: uid(), text: "“Courts and Coalitions.” American Political Science Association Annual Meeting, Philadelphia", date: "Sep 2025" },
          { id: uid(), text: "“Text as Data for Judicial Politics.” Midwest Political Science Association, Chicago", date: "Apr 2024" },
        ],
      },
      {
        id: uid(),
        type: "skills",
        title: "Skills",
        visible: true,
        items: [
          { id: uid(), label: "Methods", value: "Causal inference, text analysis, survey experiments" },
          { id: uid(), label: "Software", value: "R, Python, Stata, LaTeX" },
          { id: uid(), label: "Languages", value: "English (native), Yoruba (native), French (professional)" },
        ],
      },
    ],
    createdAt: now,
    updatedAt: now,
  };
}
