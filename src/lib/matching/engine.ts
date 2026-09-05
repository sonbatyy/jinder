import type {
  CandidateInput,
  DimensionResult,
  MatchScore,
  RoleInput,
} from "./types";
import type { RemotePref, Seniority, SkillLevel } from "@prisma/client";

const LEVEL_RANK: Record<SkillLevel, number> = {
  BEGINNER: 1,
  INTERMEDIATE: 2,
  ADVANCED: 3,
  EXPERT: 4,
};

const SENIORITY_RANK: Record<Seniority, number> = {
  INTERN: 0,
  JUNIOR: 1,
  MID: 2,
  SENIOR: 3,
  LEAD: 4,
  PRINCIPAL: 5,
};

/**
 * Dimension weights. They sum to 100 so a raw score is already a percentage.
 * Skills dominate deliberately: the spec optimises for a small number of
 * well matched candidates, and skills are the strongest signal field.
 */
export const WEIGHTS = {
  skills: 45,
  experience: 15,
  seniority: 15,
  location: 12,
  compensation: 8,
  languages: 5,
} as const;

/** A candidate at or below this score is kept out of the default queue. */
export const ELIGIBILITY_THRESHOLD = 45;

function scoreSkills(candidate: CandidateInput, role: RoleInput): DimensionResult {
  const max = WEIGHTS.skills;
  if (role.requirements.length === 0) {
    return {
      dimension: "skills",
      label: "Skills",
      earned: max * 0.6,
      max,
      detail: "This role lists no specific skill requirements.",
      matched: candidate.skills.slice(0, 6).map((s) => s.name),
      gaps: [],
    };
  }

  const owned = new Map(candidate.skills.map((s) => [s.skillId, s]));
  const matched: string[] = [];
  const gaps: string[] = [];
  let earnedWeight = 0;
  let totalWeight = 0;

  for (const req of role.requirements) {
    // A must have counts double, on top of its own weight.
    const weight = req.weight * (req.mustHave ? 2 : 1);
    totalWeight += weight;

    const has = owned.get(req.skillId);
    if (!has) {
      gaps.push(req.mustHave ? `${req.name} (must have)` : req.name);
      continue;
    }
    const levelRatio = Math.min(1, LEVEL_RANK[has.level] / LEVEL_RANK[req.minLevel]);
    earnedWeight += weight * levelRatio;
    if (levelRatio >= 1) matched.push(req.name);
    else {
      matched.push(`${req.name} (${has.level.toLowerCase()})`);
      gaps.push(`${req.name}: wants ${req.minLevel.toLowerCase()}`);
    }
  }

  const ratio = totalWeight === 0 ? 0 : earnedWeight / totalWeight;
  const hit = matched.length;
  return {
    dimension: "skills",
    label: "Skills",
    earned: Math.round(ratio * max * 10) / 10,
    max,
    detail: `Matches ${hit} of ${role.requirements.length} listed skills.`,
    matched,
    gaps,
  };
}

function scoreExperience(candidate: CandidateInput, role: RoleInput): DimensionResult {
  const max = WEIGHTS.experience;
  const need = role.minYears;
  const have = candidate.yearsExperience;
  let ratio: number;
  if (need <= 0) ratio = 1;
  else if (have >= need) ratio = 1;
  else ratio = Math.max(0, have / need);

  return {
    dimension: "experience",
    label: "Experience",
    earned: Math.round(ratio * max * 10) / 10,
    max,
    detail:
      need <= 0
        ? `${have} yrs of experience; no minimum set.`
        : have >= need
          ? `${have} yrs, meets the ${need} yr minimum.`
          : `${have} yrs against a ${need} yr minimum.`,
    matched: have >= need ? [`${have} yrs experience`] : [],
    gaps: have >= need ? [] : [`${need - have} yrs short of the minimum`],
  };
}

function scoreSeniority(candidate: CandidateInput, role: RoleInput): DimensionResult {
  const max = WEIGHTS.seniority;
  if (!candidate.seniority) {
    return {
      dimension: "seniority",
      label: "Seniority",
      earned: max * 0.5,
      max,
      detail: "Candidate has not stated a seniority level.",
      matched: [],
      gaps: ["Seniority not stated"],
    };
  }
  const distance = Math.abs(SENIORITY_RANK[candidate.seniority] - SENIORITY_RANK[role.seniority]);
  // Exact = full marks, one band off = 60%, two = 25%, beyond = 0.
  const ratio = distance === 0 ? 1 : distance === 1 ? 0.6 : distance === 2 ? 0.25 : 0;
  const label = candidate.seniority.toLowerCase();
  return {
    dimension: "seniority",
    label: "Seniority",
    earned: Math.round(ratio * max * 10) / 10,
    max,
    detail:
      distance === 0
        ? `${label} matches the role exactly.`
        : `${label} against a ${role.seniority.toLowerCase()} role.`,
    matched: distance === 0 ? [`${label} level`] : [],
    gaps: distance === 0 ? [] : [`${distance} band${distance > 1 ? "s" : ""} from the target level`],
  };
}

const REMOTE_COMPATIBLE: Record<RemotePref, RemotePref[]> = {
  ANY: ["ANY", "REMOTE", "HYBRID", "ONSITE"],
  REMOTE: ["ANY", "REMOTE"],
  HYBRID: ["ANY", "HYBRID", "ONSITE"],
  ONSITE: ["ANY", "ONSITE", "HYBRID"],
};

function sameCity(a: string, b: string) {
  const norm = (s: string) => s.toLowerCase().split(",")[0].trim();
  return a.length > 0 && b.length > 0 && norm(a) === norm(b);
}

function scoreLocation(candidate: CandidateInput, role: RoleInput): DimensionResult {
  const max = WEIGHTS.location;
  const workStyleFits = REMOTE_COMPATIBLE[candidate.remotePref].includes(role.remotePref);
  const cityFits = sameCity(candidate.location, role.location);

  let ratio = 0;
  const matched: string[] = [];
  const gaps: string[] = [];

  if (role.remotePref === "REMOTE" || candidate.remotePref === "ANY") {
    ratio = 1;
    matched.push(role.remotePref === "REMOTE" ? "Remote role" : "Open to any work style");
  } else if (workStyleFits && cityFits) {
    ratio = 1;
    matched.push(`Both in ${role.location}`, `${role.remotePref.toLowerCase()} works for both`);
  } else if (workStyleFits) {
    ratio = 0.55;
    matched.push(`${role.remotePref.toLowerCase()} works for both`);
    gaps.push(`Candidate is in ${candidate.location || "an unstated location"}`);
  } else if (cityFits) {
    ratio = 0.5;
    matched.push(`Both in ${role.location}`);
    gaps.push(`Wants ${candidate.remotePref.toLowerCase()}, role is ${role.remotePref.toLowerCase()}`);
  } else {
    gaps.push(`Wants ${candidate.remotePref.toLowerCase()} in ${candidate.location || "an unstated location"}`);
  }

  return {
    dimension: "location",
    label: "Location & work style",
    earned: Math.round(ratio * max * 10) / 10,
    max,
    detail: matched[0] ?? "Location and work style do not line up.",
    matched,
    gaps,
  };
}

function scoreCompensation(candidate: CandidateInput, role: RoleInput): DimensionResult {
  const max = WEIGHTS.compensation;
  const cMin = candidate.salaryMin;
  const rMax = role.salaryMax;
  const rMin = role.salaryMin;

  // Two currencies with no rate cannot be compared honestly, so this scores
  // neutral rather than inventing a conversion.
  if (candidate.salaryCurrency !== role.salaryCurrency) {
    return {
      dimension: "compensation",
      label: "Compensation",
      earned: max * 0.6,
      max,
      detail: `Quoted in ${candidate.salaryCurrency} against a band in ${role.salaryCurrency}, so this is not compared.`,
      matched: [],
      gaps: [],
    };
  }

  if (cMin == null || (rMax == null && rMin == null)) {
    return {
      dimension: "compensation",
      label: "Compensation",
      earned: max * 0.6,
      max,
      detail: "Not enough salary information to compare.",
      matched: [],
      gaps: [],
    };
  }

  const band = rMax ?? rMin!;
  if (band >= cMin) {
    return {
      dimension: "compensation",
      label: "Compensation",
      earned: max,
      max,
      detail: "The role's band covers the candidate's expectation.",
      matched: ["Salary expectations align"],
      gaps: [],
    };
  }
  // Within 15% under is a soft miss, further is a hard one.
  const shortfall = (cMin - band) / cMin;
  const ratio = shortfall <= 0.15 ? 0.5 : 0;
  return {
    dimension: "compensation",
    label: "Compensation",
    earned: Math.round(ratio * max * 10) / 10,
    max,
    detail: `Candidate expects from ${cMin.toLocaleString()}, band tops out at ${band.toLocaleString()}.`,
    matched: [],
    gaps: [`${Math.round(shortfall * 100)}% below expectation`],
  };
}

function scoreLanguages(candidate: CandidateInput, role: RoleInput): DimensionResult {
  const max = WEIGHTS.languages;
  if (role.languages.length === 0) {
    return {
      dimension: "languages",
      label: "Languages",
      earned: max,
      max,
      detail: "No language requirement.",
      matched: [],
      gaps: [],
    };
  }
  const have = new Set(candidate.languages.map((l) => l.toLowerCase()));
  const matched = role.languages.filter((l) => have.has(l.toLowerCase()));
  const gaps = role.languages.filter((l) => !have.has(l.toLowerCase()));
  const ratio = matched.length / role.languages.length;
  return {
    dimension: "languages",
    label: "Languages",
    earned: Math.round(ratio * max * 10) / 10,
    max,
    detail: `Speaks ${matched.length} of ${role.languages.length} required languages.`,
    matched,
    gaps,
  };
}

/**
 * The whole engine. Deterministic, side-effect free, and explainable: every
 * point is attributable to a named dimension with human-readable detail.
 */
export function scoreMatch(candidate: CandidateInput, role: RoleInput): MatchScore {
  // A browse account has no requirements, so everyone is eligible and the score
  // is advisory only.
  const breakdown: DimensionResult[] = [
    scoreSkills(candidate, role),
    scoreExperience(candidate, role),
    scoreSeniority(candidate, role),
    scoreLocation(candidate, role),
    scoreCompensation(candidate, role),
    scoreLanguages(candidate, role),
  ];

  const total = breakdown.reduce((sum, d) => sum + d.earned, 0);
  const score = Math.max(0, Math.min(100, Math.round(total)));

  const owned = new Set(candidate.skills.map((s) => s.skillId));
  const blockers = role.requirements
    .filter((r) => r.mustHave && !owned.has(r.skillId))
    .map((r) => r.name);

  const eligible =
    role.kind === "BROWSE" || (score >= ELIGIBILITY_THRESHOLD && blockers.length === 0);

  return { score, eligible, blockers, breakdown };
}

/** Bucketed label for the score chip. */
export function scoreBand(score: number): { label: string; tone: "high" | "mid" | "low" } {
  if (score >= 80) return { label: "Strong match", tone: "high" };
  if (score >= 60) return { label: "Good match", tone: "mid" };
  return { label: "Partial match", tone: "low" };
}
