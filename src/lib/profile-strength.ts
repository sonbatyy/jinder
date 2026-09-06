/**
 * Profile completeness. Drives the nudge list on the candidate profile editor
 * and gates matching (a too-thin profile is bad supply, spec §6).
 */
export type StrengthInput = {
  headline: string;
  bio: string;
  /**
   * True when there is a photo, from either the uploaded document or the
   * legacy URL column. It used to be the URL alone, which meant uploading a
   * photo, the only way to add one, never earned its points.
   */
  hasPhoto: boolean;
  location: string;
  seniority: unknown | null;
  salaryMin: number | null;
  desiredRoles: string[];
  skillCount: number;
  experienceCount: number;
  educationCount: number;
  certificationCount: number;
  languageCount: number;
  linkCount: number;
};

type Rule = {
  key: string;
  points: number;
  label: string;
  met: (p: StrengthInput) => boolean;
};

const RULES: Rule[] = [
  { key: "headline", points: 12, label: "Write a headline", met: (p) => p.headline.trim().length >= 10 },
  { key: "bio", points: 10, label: "Add a short bio", met: (p) => p.bio.trim().length >= 80 },
  { key: "photo", points: 8, label: "Upload a photo", met: (p) => p.hasPhoto },
  { key: "location", points: 6, label: "Set your location", met: (p) => p.location.trim().length > 1 },
  { key: "seniority", points: 8, label: "State your seniority", met: (p) => p.seniority != null },
  { key: "salary", points: 6, label: "Set a salary expectation", met: (p) => p.salaryMin != null },
  { key: "desiredRoles", points: 8, label: "List the roles you want", met: (p) => p.desiredRoles.length > 0 },
  { key: "skills3", points: 12, label: "Add at least 3 skills", met: (p) => p.skillCount >= 3 },
  { key: "skills6", points: 8, label: "Add 6+ skills for better matching", met: (p) => p.skillCount >= 6 },
  { key: "experience", points: 12, label: "Add your work experience", met: (p) => p.experienceCount >= 1 },
  { key: "education", points: 4, label: "Add your education", met: (p) => p.educationCount >= 1 },
  { key: "certs", points: 2, label: "Add a certification", met: (p) => p.certificationCount >= 1 },
  { key: "languages", points: 2, label: "Add the languages you speak", met: (p) => p.languageCount >= 1 },
  { key: "links", points: 2, label: "Link a portfolio or profile", met: (p) => p.linkCount >= 1 },
];

/** Below this, a candidate cannot be matched into a queue (anti-spam, §6). */
export const MIN_STRENGTH_TO_MATCH = 50;

export function computeStrength(p: StrengthInput) {
  let score = 0;
  const missing: { key: string; label: string; points: number }[] = [];
  for (const rule of RULES) {
    if (rule.met(p)) score += rule.points;
    else missing.push({ key: rule.key, label: rule.label, points: rule.points });
  }
  missing.sort((a, b) => b.points - a.points);
  return {
    score: Math.min(100, score),
    missing,
    matchable: Math.min(100, score) >= MIN_STRENGTH_TO_MATCH,
  };
}

export function strengthBand(score: number) {
  if (score >= 85) return { label: "Excellent", tone: "high" as const };
  if (score >= MIN_STRENGTH_TO_MATCH) return { label: "Good", tone: "mid" as const };
  return { label: "Needs work", tone: "low" as const };
}
