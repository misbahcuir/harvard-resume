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

/* ─────────────────────────── Example resumes & CVs ───────────────────────────
 * Fictional people. Section structure follows the Harvard career-office examples
 * (MCS undergraduate resume; GSAS CVs in the humanities, social and life sciences).
 * Formatting: **bold**, *italic*, "- " bullet lines, " | " right-aligned text.
 */

type NoId<T> = T extends { id: string } ? Omit<T, "id"> : T;
type SectionSpec =
  | { type: "education"; title: string; items: NoId<import("./types").EducationItem>[] }
  | { type: "experience"; title: string; items: NoId<import("./types").ExperienceItem>[] }
  | { type: "list"; title: string; items: NoId<import("./types").ListItem>[] }
  | { type: "skills"; title: string; items: NoId<import("./types").SkillItem>[] }
  | { type: "text"; title: string; content: string };

function build(
  key: string,
  name: string,
  templateId: TemplateId,
  stable: boolean,
  personal: Resume["personal"],
  specs: SectionSpec[],
): Resume {
  let n = 0;
  const id = stable ? () => `${key}-${templateId}-${n++}` : makeId;
  const now = stable ? 0 : Date.now();
  const sections = specs.map((sp) => {
    const base = { id: id(), title: sp.title, visible: true };
    if (sp.type === "text") return { ...base, type: "text", content: sp.content } as Section;
    return { ...base, type: sp.type, items: sp.items.map((it) => ({ id: id(), ...it })) } as Section;
  });
  // Named after the candidate, so the editor title and the My resumes card match
  return { id: id(), name: personal.fullName || name, templateId, pageSize: "LETTER", personal, sections, createdAt: now, updatedAt: now };
}

const P = (p: Partial<Resume["personal"]>): Resume["personal"] => ({
  fullName: "", pronouns: "", headline: "", email: "", phone: "", location: "", website: "", linkedin: "", ...p,
});

/** Graduate resume (recent college graduate): one full page, the MCS structure. */
export function sampleResume(templateId: TemplateId = "classic", { stable = false } = {}): Resume {
  return build("ugrad", "Sample resume", templateId, stable,
    P({ fullName: "Jordan A. Rivera", email: "jrivera@college.example.edu", phone: "(617) 555-0142", location: "Cambridge, MA", linkedin: "linkedin.com/in/jordanrivera" }),
    [
      { type: "education", title: "Education", items: [
        { institution: "Harvard University", location: "Cambridge, MA", degree: "A.B., Economics, Secondary in Computer Science", date: "May 2026", grade: "GPA 3.85 / 4.00",
          details: "**Thesis:** *Credit Access and Small Business Growth in Emerging Markets*\n**Relevant Coursework:** Econometrics, Data Structures, Behavioral Finance, Machine Learning, Development Economics\n**Honors:** John Harvard Scholar, Dean's List | 2024 – 2025" },
        { institution: "London School of Economics", location: "London, United Kingdom", degree: "Study Abroad, General Course in Economics", date: "Sep 2025 – Dec 2025", grade: "",
          details: "" },
        { institution: "Lincoln Park High School", location: "Chicago, IL", degree: "High School Diploma, International Baccalaureate", date: "June 2023", grade: "IB 43 / 45",
          details: "National Merit Scholar; captain, Academic Decathlon" },
      ] },
      { type: "experience", title: "Experience", items: [
        { organization: "Brightline Capital Partners", location: "New York, NY", title: "Investment Banking Summer Analyst", date: "Jun 2026 – Aug 2026",
          bullets: "Built three-statement financial models for 4 middle-market M&A transactions totaling $1.2B\nDrafted 30+ pages of pitch materials, including industry landscapes and comparable company analyses\nAutomated weekly pipeline reporting in Python, reducing preparation time by 6 hours per week" },
        { organization: "Harvard Kennedy School, Center for International Development", location: "Cambridge, MA", title: "Research Assistant", date: "Jan 2025 – May 2026",
          bullets: "Cleaned and analyzed survey data from 2,400 small firms using Stata and R\nCo-authored a policy brief on microfinance regulation circulated to 12 ministries" },
        { organization: "City Year Boston", location: "Boston, MA", title: "Math Tutor (Part-time)", date: "Sep 2023 – May 2024",
          bullets: "Tutored 15 ninth-grade students twice weekly; class pass rate rose from 71% to 88%" },
      ] },
      { type: "experience", title: "Leadership & Activities", items: [
        { organization: "Harvard Undergraduate Economics Association", location: "Cambridge, MA", title: "President", date: "Mar 2025 – May 2026",
          bullets: "Lead a 25-member board organizing speaker events for 600+ students\nGrew sponsorship revenue by 40% through new alumni partnerships" },
        { organization: "Harvard Financial Analysts Club", location: "Cambridge, MA", title: "Education Chair", date: "Sep 2024 – Mar 2025",
          bullets: "Designed a 10-week valuation curriculum completed by 120 first-year members" },
      ] },
      { type: "list", title: "Awards & Honors", items: [
        { text: "John Harvard Scholar, awarded for academic achievement in the top 5% of class", date: "2025" },
        { text: "Detur Book Prize, for outstanding first-year academic performance", date: "2024" },
      ] },
      { type: "skills", title: "Skills & Interests", items: [
        { label: "Technical", value: "Python (pandas, scikit-learn), R, Stata, SQL, Excel (advanced), Tableau, LaTeX" },
        { label: "Language", value: "Spanish (native), Portuguese (proficient), French (conversational)" },
        { label: "Laboratory", value: "Survey design, randomized field experiments, Qualtrics" },
        { label: "Interests", value: "Marathon running, Latin jazz piano, urban sketching" },
      ] },
    ]);
}

/** Industry resume (PhD to industry): two pages, the Diego-style structure. */
export function industrySampleResume(templateId: TemplateId = "modern", { stable = false } = {}): Resume {
  return build("industry", "Sample industry resume", templateId, stable,
    P({ fullName: "Priya S. Raman, Ph.D.", email: "priya.raman@example.com", phone: "(617) 555-0167", location: "Boston, MA", linkedin: "linkedin.com/in/priyaraman", website: "github.com/praman" }),
    [
      { type: "text", title: "Summary", content: "Computational biologist and data scientist with 7 years of experience turning large, messy biological data into decisions. Led machine-learning projects from first prototype to production at a clinical-stage biotech, and managed cross-functional teams of scientists and engineers." },
      { type: "education", title: "Education and Awards", items: [
        { institution: "Harvard University", location: "Cambridge, MA", degree: "Ph.D., Systems Biology", date: "May 2022", grade: "",
          details: "**Dissertation:** *Predicting Drug Response from Single-Cell Transcriptomes*\nNSF Graduate Research Fellow | 2017 – 2020\nHarvard Horizons Scholar | 2021" },
        { institution: "University of California, Berkeley", location: "Berkeley, CA", degree: "B.S., Bioengineering, summa cum laude", date: "May 2016", grade: "GPA 3.94 / 4.00",
          details: "Phi Beta Kappa; Regents' and Chancellor's Scholar" },
      ] },
      { type: "skills", title: "Skills and Techniques", items: [
        { label: "Machine learning", value: "PyTorch, scikit-learn, gradient boosting, graph neural networks, Bayesian modeling, experiment design" },
        { label: "Data engineering", value: "Python, SQL, Spark, Airflow, dbt, AWS (S3, SageMaker, Batch), Docker, Git" },
        { label: "Biology", value: "Single-cell and bulk RNA-seq, CRISPR screens, proteomics, high-content imaging analysis" },
        { label: "Communication", value: "Stakeholder roadmaps, executive presentations, technical writing, mentoring" },
      ] },
      { type: "experience", title: "Professional Experience", items: [
        { organization: "Lumen Therapeutics", location: "Boston, MA", title: "Senior Data Scientist, Machine Learning", date: "Mar 2024 – Present",
          bullets: "Lead a team of 4 building models that rank drug candidates; the ranking now decides 60% of lab screening slots\nCut screening cost per validated hit by 35% ($2.1M a year) by moving to active-learning experiment design\nPartnered with chemistry and clinical teams to define success metrics and a quarterly model roadmap\nIntroduced model monitoring and data contracts, reducing pipeline failures from weekly to under one a quarter" },
        { organization: "Lumen Therapeutics", location: "Boston, MA", title: "Data Scientist", date: "Jul 2022 – Mar 2024",
          bullets: "Built the company's first single-cell analysis pipeline, processing 3M+ cells per study in under 2 hours\nDeveloped a biomarker classifier (AUC 0.89) used to select patients for a Phase I trial\nWrote internal Python libraries adopted by 30+ scientists" },
        { organization: "Broad Institute of MIT and Harvard", location: "Cambridge, MA", title: "Data Science Intern, Cancer Program", date: "Jun 2021 – Aug 2021",
          bullets: "Analyzed genome-wide CRISPR screens across 800 cell lines to prioritize 12 new drug targets\nPresented findings to program leadership; two targets advanced to validation" },
      ] },
      { type: "experience", title: "Research Experience", items: [
        { organization: "Harvard Medical School, Department of Systems Biology", location: "Boston, MA", title: "Doctoral Researcher, Lab of Prof. Elena Marsh", date: "Sep 2016 – May 2022",
          bullets: "Designed a deep-learning model predicting drug response from single-cell data, outperforming prior methods by 22%\nGenerated and analyzed 40 single-cell datasets; released an open-source toolkit with 1,500+ GitHub stars\nMentored 5 undergraduate and master's students, three of whom co-authored papers" },
        { organization: "University of California, Berkeley", location: "Berkeley, CA", title: "Undergraduate Researcher", date: "Jan 2014 – May 2016",
          bullets: "Engineered microfluidic devices for bacterial growth assays; first-author poster at the BMES Annual Meeting" },
      ] },
      { type: "list", title: "Selected Projects", items: [
        { text: "**cellrank-lite** (open source): fast trajectory inference for single-cell data, used by 40+ labs", date: "2021" },
        { text: "**Assay Planner**: internal tool that schedules lab experiments around model uncertainty, adopted by 3 teams", date: "2024" },
        { text: "**Kaggle, Open Problems in Single-Cell Analysis**: top 2% of 1,200 teams", date: "2022" },
      ] },
      { type: "experience", title: "Leadership and Science Communication", items: [
        { organization: "Harvard Graduate Women in Science and Engineering", location: "Cambridge, MA", title: "Co-President", date: "2019 – 2021",
          bullets: "Ran a mentoring program pairing 120 graduate students with industry scientists" },
        { organization: "Science in the News, Harvard University", location: "Cambridge, MA", title: "Writer and Speaker", date: "2018 – 2020",
          bullets: "Wrote 8 public articles on genomics and gave public lectures to audiences of 150+" },
      ] },
      { type: "list", title: "Publications and Patents", items: [
        { text: "**Raman, P. S.**, Ortiz, L., and Marsh, E. “Predicting drug response from single-cell transcriptomes.” *Nature Methods*, 19: 1021–1030.", date: "2022" },
        { text: "Chen, H., **Raman, P. S.**, et al. “Active learning for efficient compound screening.” *Cell Systems*, 15: 88–101.", date: "2024" },
        { text: "**Raman, P. S.**, and Marsh, E. “A benchmark for single-cell perturbation models.” *Bioinformatics*, 37: 4410–4418.", date: "2021" },
        { text: "US Patent Application 18/123,456: *Methods for ranking therapeutic candidates using uncertainty-aware models*", date: "2025" },
      ] },
      { type: "list", title: "Certifications", items: [
        { text: "AWS Certified Machine Learning, Specialty", date: "2023" },
        { text: "Certificate in Management for Scientists, Harvard Extension School", date: "2021" },
      ] },
    ]);
}

/** Academic CV: several pages, the Sabine / Magda structure. */
export function academicSampleResume(templateId: TemplateId = "scholar", { stable = false } = {}): Resume {
  return build("hss", "Sample academic CV", templateId, stable,
    P({ fullName: "Amara N. Okafor", pronouns: "she/her", headline: "Department of Government, Harvard University, Cambridge, MA 02138", email: "aokafor@g.example.edu", phone: "(617) 555-0188", website: "amaraokafor.example.com" }),
    [
      { type: "education", title: "Education", items: [
        { institution: "Harvard University", location: "Cambridge, MA", degree: "Ph.D., Government", date: "Expected May 2027", grade: "",
          details: "**Dissertation:** *Courts, Coalitions and Constitutional Change in West Africa*\nCommittee: Prof. Daniel Reyes (chair), Prof. Hannah Liu, Prof. Samuel Mensah\n**Fields:** Comparative Politics, Political Economy, Quantitative Methods" },
        { institution: "University of Oxford", location: "Oxford, United Kingdom", degree: "M.Phil., Politics (Comparative Government)", date: "June 2021", grade: "Distinction",
          details: "**Thesis:** *Judicial Independence after Democratic Transitions*\nAdvisor: Prof. Margaret Ellis" },
        { institution: "University of Lagos", location: "Lagos, Nigeria", degree: "B.Sc., Political Science", date: "July 2019", grade: "First Class Honours",
          details: "**Honors:** Valedictorian, Faculty of Social Sciences | 2019\nExchange semester, Sciences Po Paris | Spring 2018" },
      ] },
      { type: "list", title: "Research Interests", items: [
        { text: "Judicial politics and constitutional courts", date: "" },
        { text: "Coalition formation in new democracies", date: "" },
        { text: "Political economy of West Africa", date: "" },
        { text: "Text-as-data and causal inference", date: "" },
      ] },
      { type: "list", title: "Publications", items: [
        { text: "Okafor, A. N. “Judges as Coalition Partners: Evidence from Ghana.” *Comparative Politics Review*, 58(2): 211–239.", date: "2025" },
        { text: "Okafor, A. N. and Reyes, D. “Measuring Court Independence with Text.” *Journal of Law and Courts*, 12(1): 45–72.", date: "2024" },
        { text: "Okafor, A. N. “Electoral Courts and Losers' Consent.” In *Elections in Africa*, ed. K. Boateng. Oxford University Press, 133–158. Book chapter.", date: "2023" },
        { text: "Okafor, A. N. Review of *Constitutional Bargains* by J. Mwangi. *Perspectives on Politics*, 21(3): 1102–1103.", date: "2023" },
      ] },
      { type: "list", title: "Works in Progress", items: [
        { text: "“When Do Courts Defy Presidents? A Survey Experiment in Nigeria.” Manuscript under review.", date: "" },
        { text: "“Coalitions on the Bench” (with H. Liu). Data collection in progress.", date: "" },
        { text: "*Courts and Coalitions*. Book manuscript based on the dissertation, in preparation.", date: "" },
      ] },
      { type: "list", title: "Policy Publications", items: [
        { text: "“Protecting Election Courts.” Policy brief, Weatherhead Center for International Affairs.", date: "2025" },
        { text: "“Judicial Appointments Reform in West Africa.” Report for the Africa Governance Forum (with S. Mensah).", date: "2024" },
      ] },
      { type: "list", title: "Fellowships and Grants", items: [
        { text: "Dissertation Completion Fellowship, Harvard Kenneth C. Griffin Graduate School of Arts and Sciences", date: "2026 – 2027" },
        { text: "National Science Foundation Doctoral Dissertation Research Improvement Grant ($18,000)", date: "2025" },
        { text: "Weatherhead Center for International Affairs, Graduate Student Associate", date: "2024 – 2026" },
        { text: "Center for African Studies Summer Research Grant, Harvard University", date: "2023" },
        { text: "Clarendon Scholarship, University of Oxford", date: "2019 – 2021" },
      ] },
      { type: "list", title: "Selected Awards and Honors", items: [
        { text: "Best Graduate Student Paper, APSA Law and Courts Section", date: "2025" },
        { text: "Derek Bok Center Certificate of Distinction in Teaching, Harvard University", date: "2024, 2025" },
        { text: "Gabriel Almond Prize for Best Paper in Comparative Politics (honorable mention)", date: "2024" },
      ] },
      { type: "list", title: "Conference Presentations", items: [
        { text: "“Courts and Coalitions.” American Political Science Association Annual Meeting, Philadelphia", date: "Sep 2025" },
        { text: "“When Do Courts Defy Presidents?” African Studies Association Annual Meeting, Chicago", date: "Nov 2024" },
        { text: "“Text as Data for Judicial Politics.” Midwest Political Science Association, Chicago", date: "Apr 2024" },
        { text: "“Electoral Courts and Losers' Consent.” International Studies Association, Montreal", date: "Mar 2023" },
      ] },
      { type: "list", title: "Invited Talks", items: [
        { text: "Comparative Politics Workshop, Yale University", date: "Feb 2026" },
        { text: "Centre for Democracy and Development, Abuja", date: "Jul 2025" },
      ] },
      { type: "list", title: "Conference Organization", items: [
        { text: "Co-organizer, *Courts in New Democracies* workshop, Harvard University (40 participants, 6 countries)", date: "2025" },
        { text: "Panel chair, “Judicial Politics in Africa,” African Studies Association", date: "2024" },
      ] },
      { type: "experience", title: "Teaching Experience", items: [
        { organization: "Harvard University", location: "Cambridge, MA", title: "Teaching Fellow, Introduction to Comparative Politics (Prof. D. Reyes)", date: "Fall 2024, Fall 2025",
          bullets: "Led two weekly sections of 18 students; designed problem sets and graded all written work\nCourse evaluation 4.9 / 5.0; nominated for the Bok Center teaching award" },
        { organization: "Harvard University", location: "Cambridge, MA", title: "Teaching Fellow, Quantitative Methods II (Prof. H. Liu)", date: "Spring 2025",
          bullets: "Taught R labs on regression and causal inference to 45 graduate students" },
        { organization: "University of Lagos", location: "Lagos, Nigeria", title: "Graduate Assistant, Department of Political Science", date: "2019",
          bullets: "Ran tutorials for 60 first-year students in African politics" },
      ] },
      { type: "list", title: "Mentoring", items: [
        { text: "Senior thesis advisor to two Government concentrators (one awarded *summa cum laude*)", date: "2025 – 2026" },
        { text: "Mentor, Harvard Graduate School Diversity Program summer research initiative", date: "2024" },
      ] },
      { type: "experience", title: "International Research and Fieldwork", items: [
        { organization: "Ghana, Nigeria and Senegal", location: "", title: "Dissertation fieldwork: 85 interviews with judges, lawyers and party officials", date: "2023 – 2025",
          bullets: "Collected and digitized 12,000 court rulings for an original dataset" },
      ] },
      { type: "experience", title: "Related Professional Experience", items: [
        { organization: "Centre for Democracy and Development", location: "Abuja, Nigeria", title: "Research Analyst", date: "2021 – 2022",
          bullets: "Monitored electoral disputes and wrote briefs for international election observers\nManaged a team of 6 field researchers across 4 states" },
      ] },
      { type: "experience", title: "Publishing Experience", items: [
        { organization: "Harvard Journal of African Studies", location: "Cambridge, MA", title: "Managing Editor", date: "2023 – 2024",
          bullets: "Oversaw peer review for 35 submissions and the publication of two issues" },
      ] },
      { type: "list", title: "Digital Projects", items: [
        { text: "**West African Courts Database**: open dataset of 12,000 rulings with a searchable web interface", date: "2025" },
      ] },
      { type: "list", title: "Service and Leadership", items: [
        { text: "Graduate Student Representative, Department of Government", date: "2024 – 2025" },
        { text: "Reviewer for *Comparative Political Studies* and *African Affairs*", date: "2023 – Present" },
      ] },
      { type: "skills", title: "Languages", items: [
        { label: "Languages", value: "English (native), Yoruba (native), French (professional), Hausa (reading)" },
      ] },
      { type: "skills", title: "Computer Skills", items: [
        { label: "Software", value: "R, Python, Stata, Qualtrics, NVivo, LaTeX, Git" },
        { label: "Methods", value: "Causal inference, text analysis, survey experiments, Bayesian measurement models" },
      ] },
      { type: "list", title: "Professional Affiliations", items: [
        { text: "American Political Science Association; African Studies Association; Law and Society Association", date: "" },
      ] },
      { type: "list", title: "References", items: [
        { text: "**Prof. Daniel Reyes** (chair), Department of Government, Harvard University · dreyes@g.example.edu", date: "" },
        { text: "**Prof. Hannah Liu**, Department of Government, Harvard University · hliu@g.example.edu", date: "" },
        { text: "**Prof. Samuel Mensah**, Department of Political Science, University of Ghana · smensah@ug.example.edu", date: "" },
      ] },
    ]);
}

/** Life-science research CV: several pages, the Ellen-style structure. */
export function researchSampleResume(templateId: TemplateId = "academic", { stable = false } = {}): Resume {
  return build("sci", "Sample research CV", templateId, stable,
    P({ fullName: "Daniel K. Mensah", email: "dmensah@fas.example.edu", phone: "(617) 555-0173", location: "Cambridge, MA", website: "orcid.org/0000-0000-0000-0000" }),
    [
      { type: "education", title: "Education", items: [
        { institution: "Harvard University", location: "Cambridge, MA", degree: "Ph.D., Neuroscience", date: "Expected May 2026", grade: "",
          details: "**Dissertation:** *Sleep-dependent consolidation of motor memories in the mouse cortex*\nAdvisor: Prof. Rachel Kim\nCommittee: Prof. Thomas Weller, Prof. Ana Ruiz, Prof. Ian Shaw" },
        { institution: "University of Michigan", location: "Ann Arbor, MI", degree: "B.S., Neuroscience, magna cum laude, minor in Computer Science", date: "May 2020", grade: "GPA 3.91 / 4.00",
          details: "**Honors Thesis:** *Dopamine signaling in reward learning*\nPhi Beta Kappa" },
      ] },
      { type: "list", title: "Grants and Awards", items: [
        { text: "NIH Ruth L. Kirschstein Predoctoral Fellowship (F31), National Institute of Neurological Disorders and Stroke", date: "2023 – 2026" },
        { text: "Harvard Brain Science Initiative Young Scientist Transitions Award", date: "2025" },
        { text: "Best Poster Award, Society for Neuroscience Annual Meeting", date: "2024" },
        { text: "Program in Neuroscience Service Award, Harvard University", date: "2023" },
        { text: "NSF Graduate Research Fellowship Program, honorable mention", date: "2020" },
      ] },
      { type: "experience", title: "Research Experience", items: [
        { organization: "Harvard Medical School, Department of Neurobiology", location: "Boston, MA", title: "Doctoral Researcher, Lab of Prof. Rachel Kim", date: "2020 – Present",
          bullets: "**Project:** How sleep consolidates newly learned motor skills\nRecorded from 4,000+ neurons in behaving mice using two-photon calcium imaging\nShowed that slow-wave sleep replays task-specific activity, predicting next-day performance (r = 0.71)\nBuilt an open-source pipeline for imaging analysis now used by 6 labs" },
        { organization: "Marine Biological Laboratory", location: "Woods Hole, MA", title: "Student, Neural Systems and Behavior Course", date: "Summer 2022",
          bullets: "Completed intensive training in electrophysiology, optogenetics and invertebrate model systems" },
        { organization: "University of Michigan, Department of Psychology", location: "Ann Arbor, MI", title: "Undergraduate Researcher, Lab of Prof. Ana Ruiz", date: "2018 – 2020",
          bullets: "**Project:** Dopamine release during reward learning in rats\nPerformed fast-scan cyclic voltammetry and stereotaxic surgery; co-author on one publication" },
      ] },
      { type: "list", title: "Publications", items: [
        { text: "**Mensah, D. K.**, Ortiz, L., and Kim, R. “Sleep replay predicts motor skill consolidation.” *Neuron*, 112(4): 601–615.", date: "2024" },
        { text: "Patel, S., **Mensah, D. K.**, and Kim, R. “An open pipeline for large-scale calcium imaging.” *eLife*, 12: e88123.", date: "2023" },
        { text: "Ruiz, A., Barnes, J., **Mensah, D. K.**, et al. “Phasic dopamine and value updating.” *Journal of Neuroscience*, 41(9): 1985–1997.", date: "2021" },
        { text: "**Mensah, D. K.** and Kim, R. “Cortical ensembles reorganize during skill learning.” Under review at *Nature Neuroscience*.", date: "" },
      ] },
      { type: "list", title: "Conference Presentations", items: [
        { text: "**Mensah, D. K.** “Sleep replay and motor memory.” Society for Neuroscience Annual Meeting, Chicago. Poster, best poster award.", date: "Nov 2024" },
        { text: "**Mensah, D. K.** “Imaging cortex across sleep and wake.” Cosyne, Lisbon. Talk.", date: "Mar 2024" },
        { text: "**Mensah, D. K.** “Motor learning ensembles.” Gordon Research Conference on Sleep, Lewiston. Poster.", date: "Jun 2023" },
      ] },
      { type: "experience", title: "Teaching Experience", items: [
        { organization: "Harvard College", location: "Cambridge, MA", title: "Teaching Fellow, Introduction to Neurobiology (MCB 80)", date: "Fall 2022, Fall 2023",
          bullets: "Taught weekly sections of 20 students and wrote exam questions; Certificate of Distinction in Teaching" },
        { organization: "Harvard College", location: "Cambridge, MA", title: "Guest Lecturer, Neurobiology of Behavior", date: "Spring 2025",
          bullets: "" },
      ] },
      { type: "list", title: "Mentoring", items: [
        { text: "Supervised 4 undergraduate researchers; two wrote senior theses and one won a Hoopes Prize", date: "2021 – Present" },
        { text: "Mentor, Harvard Summer Research Program in Neuroscience", date: "2022, 2023" },
      ] },
      { type: "experience", title: "Leadership Experience", items: [
        { organization: "Harvard Neuroscience Graduate Council", location: "Cambridge, MA", title: "Co-Chair", date: "2022 – 2024",
          bullets: "Represented 140 students to program leadership; launched a peer mentoring program for first-year students" },
      ] },
      { type: "list", title: "Science Communication and Outreach", items: [
        { text: "Speaker, Cambridge Science Festival: “What your brain does while you sleep” (audience of 200)", date: "2024" },
        { text: "Writer, *Science in the News* blog, 6 articles for a general audience", date: "2021 – 2023" },
      ] },
      { type: "skills", title: "Skills and Techniques", items: [
        { label: "Experimental", value: "Two-photon imaging, head-fixed behavior, stereotaxic surgery, optogenetics, histology, confocal microscopy" },
        { label: "Computational", value: "Python, MATLAB, Suite2p, DeepLabCut, PyTorch, Git, high-performance computing (SLURM)" },
      ] },
      { type: "list", title: "Professional Associations", items: [
        { text: "Society for Neuroscience; Sleep Research Society; Society for Neuroscience Trainee Advisory Committee", date: "" },
      ] },
      { type: "list", title: "References", items: [
        { text: "**Prof. Rachel Kim**, Department of Neurobiology, Harvard Medical School · rkim@hms.example.edu", date: "" },
        { text: "**Prof. Thomas Weller**, Department of Molecular and Cellular Biology, Harvard University · tweller@fas.example.edu", date: "" },
        { text: "**Prof. Ana Ruiz**, Department of Psychology, University of Michigan · aruiz@umich.example.edu", date: "" },
      ] },
    ]);
}

/** Early-career CV (master's graduate, research assistant): two pages, the Magda-style structure. */
export function earlyCareerSampleResume(templateId: TemplateId = "garamond", { stable = false } = {}): Resume {
  return build("early", "Sample early-career CV", templateId, stable,
    P({ fullName: "Lina M. Haddad", pronouns: "she/her", email: "lhaddad@example.com", phone: "(617) 555-0194", location: "Cambridge, MA", website: "linahaddad.example.com" }),
    [
      { type: "education", title: "Education", items: [
        { institution: "Harvard University", location: "Cambridge, MA", degree: "Master in Public Policy", date: "May 2025", grade: "",
          details: "**Policy Analysis Exercise:** *Expanding Broadband Subsidies for Rural Schools*, for the Massachusetts Department of Education\n**Concentration:** Social and Urban Policy\nTeaching Fellow, Quantitative Analysis | 2024" },
        { institution: "American University of Beirut", location: "Beirut, Lebanon", degree: "B.A., Economics, with High Distinction", date: "June 2021", grade: "GPA 3.89 / 4.00",
          details: "**Thesis:** *Remittances and Household Education Spending*\nDean's Honor List, all semesters" },
      ] },
      { type: "list", title: "Research Interests", items: [
        { text: "Education access and digital inclusion", date: "" },
        { text: "Program evaluation and field experiments", date: "" },
        { text: "Public finance in middle-income countries", date: "" },
      ] },
      { type: "experience", title: "Research Experience", items: [
        { organization: "Harvard Kennedy School, Evidence for Policy Design", location: "Cambridge, MA", title: "Research Associate", date: "Jul 2025 – Present",
          bullets: "Manage data for a randomized evaluation of school internet subsidies across 300 schools\nBuilt reproducible cleaning pipelines in R and Stata and wrote the pre-analysis plan\nPresent monthly results to government partners and the principal investigators" },
        { organization: "Harvard Kennedy School", location: "Cambridge, MA", title: "Research Assistant to Prof. Maria Lopez", date: "Sep 2023 – May 2025",
          bullets: "Assembled a 20-year panel of municipal budgets from 1,200 public reports\nDrafted literature reviews and replication files for two working papers" },
        { organization: "World Bank, Education Global Practice", location: "Washington, DC", title: "Summer Intern", date: "Jun 2024 – Aug 2024",
          bullets: "Analyzed learning-loss survey data from 4 countries for a regional report" },
      ] },
      { type: "list", title: "Works in Progress", items: [
        { text: "“Connected Classrooms: Internet Subsidies and Student Learning” (with M. Lopez). Data collection in progress.", date: "" },
        { text: "“Who Pays for Public Schools? Evidence from Municipal Budgets.” Working paper.", date: "2025" },
      ] },
      { type: "list", title: "Presentations", items: [
        { text: "“Internet Subsidies and Learning.” Association for Public Policy Analysis and Management, Washington, DC", date: "Nov 2025" },
        { text: "“Remittances and Schooling.” Harvard Kennedy School student research conference", date: "Apr 2024" },
      ] },
      { type: "list", title: "Selected Grants and Honors", items: [
        { text: "Harvard Kennedy School Fellowship, full tuition", date: "2023 – 2025" },
        { text: "Center for International Development Summer Research Grant", date: "2024" },
        { text: "Rafic Hariri Scholarship for Academic Excellence", date: "2017 – 2021" },
      ] },
      { type: "experience", title: "Teaching and Mentoring", items: [
        { organization: "Harvard Kennedy School", location: "Cambridge, MA", title: "Teaching Fellow, Quantitative Analysis and Empirical Methods", date: "Fall 2024",
          bullets: "Led weekly review sessions for 60 students; course evaluation 4.8 / 5.0" },
        { organization: "Code for Lebanon", location: "Beirut, Lebanon", title: "Volunteer Data Mentor", date: "2020 – 2022",
          bullets: "Taught introductory Python and spreadsheets to 40 secondary-school students" },
      ] },
      { type: "experience", title: "Related Professional Experience", items: [
        { organization: "Ministry of Finance", location: "Beirut, Lebanon", title: "Junior Economist, Budget Department", date: "Aug 2021 – Jun 2023",
          bullets: "Prepared quarterly expenditure reports for the minister's office\nBuilt the department's first dashboard tracking education spending" },
      ] },
      { type: "list", title: "Service and Affiliations", items: [
        { text: "Co-chair, Kennedy School Education Policy Professional Interest Council", date: "2024 – 2025" },
        { text: "Member, Association for Public Policy Analysis and Management", date: "2024 – Present" },
      ] },
      { type: "skills", title: "Skills", items: [
        { label: "Data", value: "R, Stata, Python, SQL, Excel, Tableau, Git" },
        { label: "Methods", value: "Randomized evaluations, difference-in-differences, survey design" },
        { label: "Languages", value: "Arabic (native), English (fluent), French (professional)" },
      ] },
      { type: "list", title: "References", items: [
        { text: "**Prof. Maria Lopez**, Harvard Kennedy School · mlopez@hks.example.edu", date: "" },
        { text: "**Dr. Karim Nassar**, World Bank, Education Global Practice · knassar@example.org", date: "" },
      ] },
    ]);
}
