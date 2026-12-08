/**
 * Fictional CVs in the formats people actually upload, as the text the in-browser reader produces:
 * one line per row, columns joined with " | ", bullets starting with "• ".
 * expect: sections the result must contain (title pattern + type, optional entry count).
 * No result may contain a summary / profile / objective section.
 */
export const FIXTURES = [
  {
    name: "Bangladeshi CV (objective, SSC/HSC, training, reference)",
    text: `CURRICULUM VITAE
Tanvir Ahmed Chowdhury
House 12, Road 5, Dhanmondi, Dhaka-1205
Mobile: +880 1712-345678 | Email: tanvir.ahmed@example.com
CAREER OBJECTIVE
To build a career in a dynamic organization where I can use my analytical skills and grow professionally while contributing to the company's success.
ACADEMIC QUALIFICATION
Master of Business Administration (MBA), Major in Finance
University of Dhaka | 2021 – 2023
CGPA: 3.62 out of 4.00
Bachelor of Business Administration (BBA)
University of Chittagong | 2016 – 2020
CGPA: 3.48 out of 4.00
Higher Secondary Certificate (HSC), Business Studies
Dhaka City College | 2015
GPA: 5.00 out of 5.00
Secondary School Certificate (SSC)
Motijheel Model High School | 2013
GPA: 5.00 out of 5.00
PROFESSIONAL EXPERIENCE
Junior Officer, Credit Risk Management
BRAC Bank Limited, Dhaka | Jan 2024 – Present
• Reviewed 40+ SME loan files per month for credit risk
• Prepared monthly portfolio quality reports for senior management
Intern, Finance Department
Grameenphone Ltd., Dhaka | Jun 2023 – Sep 2023
• Assisted in quarterly budget variance analysis
TRAINING
Financial Modeling and Valuation, BIBM, 2023
Advanced Excel for Business, LightCastle Partners, 2022
COMPUTER SKILLS
MS Office (Word, Excel, PowerPoint), SPSS, Tableau
LANGUAGE PROFICIENCY
Bangla: Native | English: Fluent
EXTRA-CURRICULAR ACTIVITIES
General Secretary, DU Finance Club (2021 – 2022)
Volunteer, Bidyanondo Foundation (2019 – 2021)
REFERENCE
Dr. Farhana Rahman
Professor, Department of Finance, University of Dhaka
Email: farhana.rahman@example.edu`,
    expect: [
      { title: /academic|education/i, type: "education", count: 4 },
      { title: /experience/i, type: "experience", count: 2 },
      { title: /training/i, type: "list" },
      { title: /computer|skill/i, type: "skills" },
      { title: /language/i, type: "skills" },
      { title: /extra/i, type: "experience|list" },
      { title: /reference/i, type: "list" },
    ],
  },
  {
    name: "US student resume with a Summary",
    text: `Maya L. Thompson
maya.thompson@example.edu | (555) 201-3344 | linkedin.com/in/mayathompson
SUMMARY
Motivated economics student with experience in data analysis and policy research, seeking a summer analyst role.
EDUCATION
Boston College | Chestnut Hill, MA
B.A. in Economics, Minor in Mathematics | May 2026
GPA: 3.78/4.00; Dean's List (all semesters)
Relevant Coursework: Econometrics, Microeconomic Theory, Linear Algebra
EXPERIENCE
Federal Reserve Bank of Boston | Boston, MA
Research Assistant Intern | Jun 2025 – Aug 2025
• Cleaned and merged three household survey datasets in Stata
• Drafted charts for a regional labor market brief
Campus Dining Services | Chestnut Hill, MA
Student Supervisor | Sep 2023 – Present
• Schedule and train a team of 12 student workers
LEADERSHIP
Economics Association | Chestnut Hill, MA
Vice President | Jan 2024 – Present
• Organize a speaker series with 6 events per semester
SKILLS
Technical: Stata, R, Python, Excel
Languages: Spanish (fluent)`,
    expect: [
      { title: /education/i, type: "education", count: 1 },
      { title: /^experience/i, type: "experience", count: 2 },
      { title: /leadership/i, type: "experience", count: 1 },
      { title: /skill/i, type: "skills" },
    ],
  },
  {
    name: "Academic CV (interests, publications, teaching, grants)",
    text: `Dr. Nusrat Jahan
Department of International Relations, University of Chittagong
nusrat.jahan@example.edu | +880 1811-223344
RESEARCH INTERESTS
Climate migration, South Asian security, Bay of Bengal maritime governance
EDUCATION
Ph.D., International Relations | 2018 – 2022
Jawaharlal Nehru University, New Delhi
Dissertation: Climate Displacement and Border Governance in South Asia
M.S.S., International Relations | 2016
University of Chittagong
APPOINTMENTS
Assistant Professor, Department of International Relations | 2022 – Present
University of Chittagong, Chattogram
Lecturer, Department of Political Science | 2017 – 2018
Premier University, Chattogram
PUBLICATIONS
Jahan, N. (2024). "Rising Seas, Shifting Borders." Journal of South Asian Studies, 12(2), 45–67.
Jahan, N., & Karim, S. (2023). "Maritime Cooperation in the Bay of Bengal." Asian Security Review, 8(1), 101–120.
CONFERENCE PRESENTATIONS
"Climate Mobility and the State," International Studies Association Annual Convention, Montreal, 2023
"Blue Economy Governance," BIISS Seminar, Dhaka, 2022
TEACHING EXPERIENCE
Introduction to International Relations (undergraduate), 2022 – Present
Theories of Global Politics (graduate), 2023 – Present
GRANTS AND AWARDS
UGC Research Grant, 2024
Best Paper Award, BISA Graduate Conference, 2021
PROFESSIONAL SERVICE
Reviewer, Journal of South Asian Studies (2023 – Present)
LANGUAGES
Bangla (native), English (fluent), Hindi (conversational)`,
    expect: [
      { title: /research interests?/i, type: "list|skills" },
      { title: /education/i, type: "education", count: 2 },
      { title: /appointment/i, type: "experience", count: 2 },
      { title: /publication/i, type: "list", count: 2 },
      { title: /presentation/i, type: "list", count: 2 },
      { title: /teaching/i, type: "experience|list" },
      { title: /grant|award/i, type: "list", count: 2 },
      { title: /service/i, type: "experience|list" },
      { title: /language/i, type: "skills" },
    ],
  },
  {
    name: "Two-column Canva CV (profile in sidebar, interleaved)",
    text: `ARIF HOSSAIN
GRAPHIC DESIGNER
PROFILE | WORK EXPERIENCE
Creative designer with 4 years of experience | Senior Graphic Designer
in branding and digital campaigns. | Pathao Ltd. | 2023 – Present
CONTACT | • Led rebranding of the rider app onboarding screens
+880 1922-556677 | • Designed 200+ social media campaign assets
arif.hossain@example.com | Graphic Designer
Mirpur, Dhaka | Bkash Limited | 2021 – 2023
SKILLS | • Created print and digital materials for 30+ campaigns
Adobe Illustrator | EDUCATION
Figma | Bachelor of Fine Arts, Graphic Design
Photoshop | University of Dhaka | 2016 – 2020
LANGUAGES
Bangla, English`,
    expect: [
      { title: /experience/i, type: "experience", count: 2 },
      { title: /education/i, type: "education", count: 1 },
      { title: /skill/i, type: "skills" },
      { title: /language/i, type: "skills" },
    ],
  },
  {
    name: "Software engineer (professional summary, projects, certifications)",
    text: `Rahim Uddin
Software Engineer | rahim.dev@example.com | github.com/rahimuddin | Sylhet, Bangladesh
PROFESSIONAL SUMMARY
Backend engineer with 5 years of experience building scalable APIs in Go and Node.js.
TECHNICAL SKILLS
Languages: Go, TypeScript, Python, SQL
Frameworks: Node.js, Express, Gin, React
Cloud & DevOps: AWS, Docker, Kubernetes, GitHub Actions
WORK EXPERIENCE
Senior Software Engineer | Brain Station 23, Dhaka | Mar 2022 – Present
• Designed a payments microservice handling 1M+ transactions per day
• Cut API p95 latency by 40% through query optimisation
Software Engineer | Tiger IT, Dhaka | Jul 2019 – Feb 2022
• Built REST APIs for a national ID verification system
PROJECTS
OpenBangla Keyboard Plugin – open-source spell checker used by 5k+ users
Dhaka Bus Tracker – real-time bus location app built with Go and Redis
CERTIFICATIONS
AWS Certified Solutions Architect – Associate, 2023
Certified Kubernetes Application Developer (CKAD), 2022
EDUCATION
B.Sc. in Computer Science and Engineering | Shahjalal University of Science and Technology | 2015 – 2019`,
    expect: [
      { title: /skill/i, type: "skills" },
      { title: /experience/i, type: "experience", count: 2 },
      { title: /project/i, type: "experience|list" },
      { title: /certific/i, type: "list", count: 2 },
      { title: /education/i, type: "education", count: 1 },
    ],
  },
  {
    name: "Unlabelled summary paragraph under the name",
    text: `Sadia Islam
sadia.islam@example.com | +880 1555-998877 | Chattogram
Dedicated public health graduate passionate about maternal health, with field experience in rural Bangladesh and strong quantitative skills.
EDUCATION
James P Grant School of Public Health, BRAC University | Dhaka
Master of Public Health | 2024
EXPERIENCE
icddr,b | Dhaka
Research Officer | Feb 2024 – Present
• Coordinate data collection across 12 rural health sites
VOLUNTEER WORK
Bangladesh Red Crescent Society | Chattogram
Volunteer | 2019 – 2022
• Supported flood relief distribution in 2020
SKILLS
Data: R, STATA, KoboToolbox
Languages: Bangla (native), English (fluent)`,
    expect: [
      { title: /education/i, type: "education", count: 1 },
      { title: /^experience/i, type: "experience", count: 1 },
      { title: /volunteer/i, type: "experience", count: 1 },
      { title: /skill/i, type: "skills" },
    ],
  },
  {
    name: "Medical CV (clinical, research, licenses)",
    text: `Dr. Imran Kabir, MBBS
imran.kabir@example.com | +880 1677-123123 | Rajshahi
OBJECTIVE
Seeking a residency position in internal medicine.
MEDICAL EDUCATION
Bachelor of Medicine and Bachelor of Surgery (MBBS) | Rajshahi Medical College | 2016 – 2022
CLINICAL EXPERIENCE
Intern Doctor | Rajshahi Medical College Hospital | 2022 – 2023
• Completed rotations in medicine, surgery, paediatrics and obstetrics
Medical Officer | Popular Diagnostic Centre, Rajshahi | 2023 – Present
RESEARCH EXPERIENCE
Research Assistant | Department of Community Medicine, RMC | 2021 – 2022
• Surveyed 300 households on hypertension awareness
LICENSES & CERTIFICATIONS
BMDC Registration No. A-123456, 2023
Basic Life Support (BLS), 2023
MEMBERSHIPS
Bangladesh Medical Association`,
    expect: [
      { title: /education/i, type: "education", count: 1 },
      { title: /clinical/i, type: "experience", count: 2 },
      { title: /research/i, type: "experience", count: 1 },
      { title: /licen|certific/i, type: "list", count: 2 },
      { title: /membership/i, type: "list" },
    ],
  },
  {
    name: "About Me + interests + achievements",
    text: `Farzana Akter
farzana.akter@example.com | linkedin.com/in/farzanaakter | Khulna
ABOUT ME
I am a hardworking and curious person who loves solving problems and working with people.
EDUCATION
Khulna University | Khulna
B.Sc. in Environmental Science | 2019 – 2023
CGPA 3.71/4.00
WORK HISTORY
WaterAid Bangladesh | Khulna
Program Assistant | Jan 2024 – Present
• Monitor WASH projects in 15 coastal unions
ACHIEVEMENTS
Champion, National Environment Olympiad 2021
Dean's Award for Academic Excellence, 2022
INTERESTS
Photography, birdwatching, debating`,
    expect: [
      { title: /education/i, type: "education", count: 1 },
      { title: /work|experience/i, type: "experience", count: 1 },
      { title: /achievement/i, type: "list", count: 2 },
      { title: /interest/i, type: "skills|list" },
    ],
  },
  {
    name: "MBA resume with Additional Information",
    text: `JONATHAN PARK
jpark@example.com • (555) 610-7788 • New York, NY
EXPERIENCE
McKinsey & Company | New York, NY
Business Analyst | 2021 – 2024
• Built a pricing model that raised a retail client's margin by 2 points
• Led a 4-person team on a supply chain diagnostic for a CPG client
Goldman Sachs | New York, NY
Summer Analyst, Investment Banking | Summer 2020
EDUCATION
Columbia Business School | New York, NY
MBA Candidate, Strategy and Finance | 2026
University of Michigan | Ann Arbor, MI
B.B.A., Ross School of Business | 2021
ADDITIONAL INFORMATION
Languages: Korean (native), English (fluent)
Interests: Marathon running, jazz piano, cooking Korean food`,
    expect: [
      { title: /experience/i, type: "experience", count: 2 },
      { title: /education/i, type: "education", count: 2 },
      { title: /additional|skill|language|interest/i, type: "skills" },
    ],
  },
  {
    name: "Teacher CV (career profile, workshops, personal details)",
    text: `Mohammad Ali Hasan
Sylhet, Bangladesh | ali.hasan@example.com | 01733-445566
CAREER PROFILE
Experienced English teacher with 8 years in secondary education.
TEACHING EXPERIENCE
Senior Teacher (English) | Sylhet Cadet College | 2019 – Present
• Teach English to classes 9–12; average SSC pass rate 100%
Assistant Teacher (English) | Blue Bird High School, Sylhet | 2015 – 2019
EDUCATION
M.A. in English | Shahjalal University of Science and Technology | 2014
B.A. (Honours) in English | Shahjalal University of Science and Technology | 2013
WORKSHOPS & SEMINARS
CELTA Preparation Workshop, British Council Dhaka, 2022
Teaching with Technology Seminar, a2i, 2021
SKILLS
Teaching: Lesson planning, classroom management, IELTS coaching
Computer: MS Office, Google Classroom`,
    expect: [
      { title: /teaching/i, type: "experience", count: 2 },
      { title: /education/i, type: "education", count: 2 },
      { title: /workshop|seminar/i, type: "list", count: 2 },
      { title: /skill/i, type: "skills" },
    ],
  },
];

export const SUMMARY_RE = /summary|profile|objective|about me|personal statement|overview/i;
