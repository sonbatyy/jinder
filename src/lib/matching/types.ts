import type { RemotePref, Seniority, SkillLevel } from "@prisma/client";

/** Plain inputs. The engine never touches Prisma, so it stays unit testable. */
export type CandidateInput = {
  id: string;
  seniority: Seniority | null;
  remotePref: RemotePref;
  location: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  desiredRoles: string[];
  industries: string[];
  yearsExperience: number;
  skills: { skillId: string; name: string; level: SkillLevel; years: number }[];
  languages: string[];
  strengthScore: number;
  boostActive: boolean;
};

export type RoleInput = {
  id: string;
  title: string;
  kind: "ROLE" | "BROWSE";
  seniority: Seniority;
  remotePref: RemotePref;
  location: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  minYears: number;
  languages: string[];
  industry: string;
  requirements: {
    skillId: string;
    name: string;
    mustHave: boolean;
    minLevel: SkillLevel;
    weight: number;
  }[];
};

export type Dimension =
  | "skills"
  | "experience"
  | "seniority"
  | "location"
  | "compensation"
  | "languages";

export type DimensionResult = {
  dimension: Dimension;
  label: string;
  /** points earned out of `max`, both already weighted */
  earned: number;
  max: number;
  /** one-line human explanation, shown verbatim in the UI */
  detail: string;
  matched: string[];
  gaps: string[];
};

export type MatchScore = {
  /** 0-100 */
  score: number;
  /**
   * Whether the candidate clears the role's bar. Never used to reject anyone.
   * it only decides the default queue vs the "everyone" view (spec §4).
   */
  eligible: boolean;
  /** must have requirements the candidate does not meet */
  blockers: string[];
  breakdown: DimensionResult[];
};
