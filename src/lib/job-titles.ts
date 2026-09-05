/**
 * Canonical job titles.
 *
 * Both sides pick from this list: a role is given a title from it, and a
 * candidate says which of them they want. That is what lets the two connect.
 * Free text on either side would mean "Front End Engineer", "Frontend Eng."
 * and "FE Developer" never matching each other.
 *
 * Grouped so the picker is navigable rather than a wall of 80 options.
 */
export const TITLE_GROUPS: { group: string; titles: string[] }[] = [
  {
    group: "Engineering",
    titles: [
      "Frontend Engineer",
      "Backend Engineer",
      "Full Stack Engineer",
      "Mobile Engineer",
      "Platform Engineer",
      "DevOps Engineer",
      "Site Reliability Engineer",
      "Security Engineer",
      "QA Engineer",
      "Embedded Engineer",
      "Engineering Manager",
      "Staff Engineer",
      "Solutions Architect",
    ],
  },
  {
    group: "Data and AI",
    titles: [
      "Data Engineer",
      "Data Analyst",
      "Data Scientist",
      "Machine Learning Engineer",
      "Analytics Engineer",
      "Research Scientist",
    ],
  },
  {
    group: "Product and design",
    titles: [
      "Product Manager",
      "Group Product Manager",
      "Product Owner",
      "Product Designer",
      "UX Designer",
      "UI Designer",
      "UX Researcher",
      "Design Lead",
      "Graphic Designer",
    ],
  },
  {
    group: "Enterprise and IT",
    titles: [
      "ServiceNow Developer",
      "Salesforce Developer",
      "SAP Consultant",
      "IT Support Specialist",
      "Systems Administrator",
      "Network Engineer",
      "Business Analyst",
      "Project Manager",
      "Scrum Master",
    ],
  },
  {
    group: "Go to market",
    titles: [
      "Account Executive",
      "Sales Development Representative",
      "Sales Manager",
      "Customer Success Manager",
      "Marketing Manager",
      "Content Strategist",
      "Growth Marketer",
      "SEO Specialist",
      "Partnerships Manager",
    ],
  },
  {
    group: "Operations and people",
    titles: [
      "Operations Manager",
      "Recruiter",
      "Talent Partner",
      "People Operations Manager",
      "HR Manager",
      "Office Manager",
      "Executive Assistant",
    ],
  },
  {
    group: "Finance and legal",
    titles: [
      "Accountant",
      "Financial Analyst",
      "Controller",
      "Legal Counsel",
      "Compliance Officer",
    ],
  },
];

export const JOB_TITLES: string[] = TITLE_GROUPS.flatMap((g) => g.titles).sort((a, b) =>
  a.localeCompare(b),
);

/** How somebody wants to work. Candidates state several, a role states one. */
export const WORK_TYPE_LABELS = {
  FULL_TIME: "Full time",
  PART_TIME: "Part time",
  CONTRACT: "Contract",
  FREELANCE: "Freelance",
  INTERNSHIP: "Internship",
} as const;

export type WorkTypeKey = keyof typeof WORK_TYPE_LABELS;
export const WORK_TYPES = Object.keys(WORK_TYPE_LABELS) as WorkTypeKey[];
