import "server-only";
import { db } from "./db";
import { scoreMatch } from "./matching/engine";
import type { CandidateInput, MatchScore, RoleInput } from "./matching/types";
import { rank, type SortMode } from "./matching/ranking";
import { MIN_STRENGTH_TO_MATCH } from "./profile-strength";
import { boostState } from "./boost";
import type { Prisma } from "@prisma/client";

// ------------------------------------------------------------ shapes

export const candidateInclude = {
  user: { select: { id: true, email: true } },
  skills: { include: { skill: true } },
  experiences: { orderBy: { startDate: "desc" } },
  educations: { orderBy: { sortIndex: "asc" } },
  certifications: true,
  languages: true,
  links: true,
  documents: { select: { id: true, kind: true }, where: { kind: "PHOTO" } },
} satisfies Prisma.CandidateProfileInclude;

export type FullCandidate = Prisma.CandidateProfileGetPayload<{ include: typeof candidateInclude }>;

export const roleInclude = {
  company: true,
  vertical: true,
  requirements: { include: { skill: true } },
} satisfies Prisma.RoleInclude;

export type FullRole = Prisma.RoleGetPayload<{ include: typeof roleInclude }>;

// ------------------------------------------------------------ adapters

export function yearsOfExperience(
  experiences: { startDate: Date; endDate: Date | null; current: boolean }[],
) {
  if (experiences.length === 0) return 0;
  const now = Date.now();
  // Union of intervals, so overlapping jobs aren't double-counted.
  const spans = experiences
    .map((e) => [e.startDate.getTime(), (e.current ? new Date(now) : (e.endDate ?? new Date(now))).getTime()] as const)
    .sort((a, b) => a[0] - b[0]);

  let total = 0;
  let [start, end] = spans[0];
  for (const [s, e] of spans.slice(1)) {
    if (s <= end) end = Math.max(end, e);
    else {
      total += end - start;
      [start, end] = [s, e];
    }
  }
  total += end - start;
  return Math.max(0, Math.round(total / (365.25 * 24 * 3600 * 1000)));
}

export function toCandidateInput(c: FullCandidate): CandidateInput {
  return {
    id: c.id,
    seniority: c.seniority,
    remotePref: c.remotePref,
    location: c.location,
    salaryMin: c.salaryMin,
    salaryMax: c.salaryMax,
    salaryCurrency: c.salaryCurrency,
    desiredRoles: c.desiredRoles,
    industries: [],
    yearsExperience: yearsOfExperience(c.experiences),
    skills: c.skills.map((s) => ({
      skillId: s.skillId,
      name: s.skill.name,
      level: s.level,
      years: s.years,
    })),
    languages: c.languages.map((l) => l.name),
    strengthScore: c.strengthScore,
    boostActive: boostState(c).active,
  };
}

export function toRoleInput(r: FullRole): RoleInput {
  return {
    id: r.id,
    title: r.title,
    kind: r.kind,
    seniority: r.seniority,
    remotePref: r.remotePref,
    location: r.location,
    salaryMin: r.salaryMin,
    salaryMax: r.salaryMax,
    salaryCurrency: r.salaryCurrency,
    minYears: r.minYears,
    languages: r.languages,
    industry: r.company.industry,
    requirements: r.requirements.map((req) => ({
      skillId: req.skillId,
      name: req.skill.name,
      mustHave: req.mustHave,
      minLevel: req.minLevel,
      weight: req.weight,
    })),
  };
}

// ------------------------------------------------------------ candidate side

export type RoleCard = { role: FullRole; score: MatchScore };

/**
 * Roles a candidate has not yet swiped, best fit first. Browse accounts are
 * excluded, because a candidate swipes on real positions only.
 */
export async function getRoleDeck(profileId: string, limit = 25): Promise<RoleCard[]> {
  const profile = await db.candidateProfile.findUnique({
    where: { id: profileId },
    include: candidateInclude,
  });
  if (!profile) return [];

  const swiped = await db.swipe.findMany({
    where: { candidateId: profileId, actor: "CANDIDATE", undone: false },
    select: { roleId: true },
  });
  const seen = new Set(swiped.map((s) => s.roleId));

  const roles = await db.role.findMany({
    where: {
      status: "OPEN",
      kind: "ROLE",
      id: { notIn: [...seen] },
      // A candidate searching for a title only sees that title. On the free
      // plan that is one job at a time; Boost widens the list, which is the
      // thing being paid for.
      ...(profile.desiredRoles.length ? { title: { in: profile.desiredRoles } } : {}),
    },
    include: roleInclude,
    orderBy: { createdAt: "desc" },
    take: 120,
  });

  const candidateInput = toCandidateInput(profile);
  return roles
    .map((role) => ({ role, score: scoreMatch(candidateInput, toRoleInput(role)) }))
    .filter((c) => c.score.score > 0)
    .sort((a, b) => b.score.score - a.score.score)
    .slice(0, limit);
}

// ------------------------------------------------------------ company side

export type QueueEntry = {
  candidate: FullCandidate;
  score: MatchScore;
  likedAt: Date | null;
  boosted: boolean;
  matched: boolean;
  card: { stage: string; shortlisted: boolean } | null;
};

/**
 * The ranked candidate queue for one role.
 *
 * `fullPool` is the spec's "never a hidden-filtered subset" escape hatch: the
 * default queue shows candidates who clear the bar, and one toggle reveals
 * everyone the recruiter could still consider.
 */
export async function getRoleQueue(
  roleId: string,
  opts: { sort?: SortMode; fullPool?: boolean; includeSwiped?: boolean } = {},
): Promise<{ role: FullRole; entries: QueueEntry[]; hiddenCount: number }> {
  const role = await db.role.findUniqueOrThrow({ where: { id: roleId }, include: roleInclude });

  const [candidates, swipes, matches, cards] = await Promise.all([
    db.candidateProfile.findMany({
      where: {
        strengthScore: { gte: MIN_STRENGTH_TO_MATCH },
        availability: { in: ["ACTIVELY_LOOKING", "OPEN"] },
        user: { status: "ACTIVE" },
      },
      include: candidateInclude,
      take: 500,
    }),
    db.swipe.findMany({ where: { roleId, undone: false } }),
    db.match.findMany({ where: { roleId }, select: { candidateId: true } }),
    db.pipelineCard.findMany({ where: { roleId } }),
  ]);

  const roleInput = toRoleInput(role);
  const companySwiped = new Set(
    swipes.filter((s) => s.actor === "ROLE").map((s) => s.candidateId),
  );
  const likedByCandidate = new Map(
    swipes
      .filter((s) => s.actor === "CANDIDATE" && s.direction === "RIGHT")
      .map((s) => [s.candidateId, s.createdAt]),
  );
  const matchedIds = new Set(matches.map((m) => m.candidateId));
  const cardByCandidate = new Map(cards.map((c) => [c.candidateId, c]));

  let hiddenCount = 0;
  const entries: QueueEntry[] = [];

  for (const candidate of candidates) {
    if (!opts.includeSwiped && companySwiped.has(candidate.id)) continue;
    const score = scoreMatch(toCandidateInput(candidate), roleInput);
    if (!score.eligible && !opts.fullPool) {
      hiddenCount += 1;
      continue;
    }
    const card = cardByCandidate.get(candidate.id);
    entries.push({
      candidate,
      score,
      likedAt: likedByCandidate.get(candidate.id) ?? null,
      boosted: boostState(candidate).active,
      matched: matchedIds.has(candidate.id),
      card: card ? { stage: card.stage, shortlisted: card.shortlisted } : null,
    });
  }

  const ranked = rank(
    entries.map((e) => ({ ...e, createdAt: e.candidate.createdAt, strengthScore: e.candidate.strengthScore })),
    opts.sort ?? "recommended",
  );

  return { role, entries: ranked, hiddenCount };
}

// ------------------------------------------------------------ privacy

/**
 * One queue across every open role at once.
 *
 * The other half of the two ways to look for somebody: rather than picking a
 * position first, this asks the simpler question, does this person fit any of
 * the jobs I am hiring for. Each candidate is scored against every open role
 * and kept at their best one, so a full stack engineer shows up once, under
 * the role they suit most, instead of once per role.
 */
export async function getAllRolesQueue(
  companyId: string,
  opts: { sort?: SortMode; fullPool?: boolean } = {},
): Promise<{ roles: FullRole[]; entries: (QueueEntry & { role: FullRole })[]; hiddenCount: number }> {
  const roles = await db.role.findMany({
    where: { companyId, kind: "ROLE", status: "OPEN" },
    include: roleInclude,
    orderBy: { createdAt: "desc" },
  });
  if (roles.length === 0) return { roles, entries: [], hiddenCount: 0 };

  const roleIds = roles.map((r) => r.id);
  const [candidates, swipes, matches, cards] = await Promise.all([
    db.candidateProfile.findMany({
      where: {
        strengthScore: { gte: MIN_STRENGTH_TO_MATCH },
        availability: { in: ["ACTIVELY_LOOKING", "OPEN"] },
        user: { status: "ACTIVE" },
      },
      include: candidateInclude,
      take: 500,
    }),
    db.swipe.findMany({ where: { roleId: { in: roleIds }, undone: false } }),
    db.match.findMany({ where: { roleId: { in: roleIds } }, select: { candidateId: true } }),
    db.pipelineCard.findMany({ where: { roleId: { in: roleIds } } }),
  ]);

  const inputs = roles.map((role) => ({ role, input: toRoleInput(role) }));
  const likedByCandidate = new Map(
    swipes
      .filter((s) => s.actor === "CANDIDATE" && s.direction === "RIGHT")
      .map((s) => [s.candidateId, s.createdAt] as const),
  );
  const matchedIds = new Set(matches.map((m) => m.candidateId));
  const cardKey = new Map(cards.map((c) => [`${c.roleId}:${c.candidateId}`, c]));

  let hiddenCount = 0;
  const entries: (QueueEntry & { role: FullRole })[] = [];

  for (const candidate of candidates) {
    const candidateInput = toCandidateInput(candidate);
    let best: { role: FullRole; score: MatchScore } | null = null;
    for (const { role, input } of inputs) {
      const score = scoreMatch(candidateInput, input);
      if (!best || score.score > best.score.score) best = { role, score };
    }
    if (!best) continue;
    if (!best.score.eligible && !opts.fullPool) {
      hiddenCount += 1;
      continue;
    }
    const card = cardKey.get(`${best.role.id}:${candidate.id}`);
    entries.push({
      candidate,
      role: best.role,
      score: best.score,
      likedAt: likedByCandidate.get(candidate.id) ?? null,
      boosted: boostState(candidate).active,
      matched: matchedIds.has(candidate.id),
      card: card ? { stage: card.stage, shortlisted: card.shortlisted } : null,
    });
  }

  const ranked = rank(
    entries.map((e) => ({ ...e, createdAt: e.candidate.createdAt, strengthScore: e.candidate.strengthScore })),
    opts.sort ?? "recommended",
  );

  return { roles, entries: ranked, hiddenCount };
}

export type PublicCandidate = {
  id: string;
  displayName: string;
  headline: string;
  bio: string;
  photoUrl: string | null;
  location: string;
  confidential: boolean;
  revealed: boolean;
  availability: string;
  seniority: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  remotePref: string;
  strengthScore: number;
  skills: { name: string; level: string; years: number }[];
  experiences: {
    title: string;
    company: string;
    startDate: Date;
    endDate: Date | null;
    current: boolean;
    description: string;
  }[];
  educations: { school: string; degree: string; field: string; endYear: number | null }[];
  certifications: { name: string; issuer: string; verified: boolean }[];
  languages: { name: string; level: string }[];
  links: { label: string; url: string }[];
  /** Hidden with the rest of the identifying detail while confidential. */
  linkedinUrl: string | null;
};

/**
 * Applies confidential mode (spec §3): while a candidate is in confidential
 * mode and not yet matched, their name, photo and employer names are withheld.
 * Skills, seniority and history stay visible so matching still works.
 */
export function toPublicCandidate(c: FullCandidate, revealed: boolean): PublicCandidate {
  const hide = c.confidential && !revealed;
  return {
    id: c.id,
    displayName: hide ? "Confidential candidate" : c.fullName,
    headline: c.headline,
    bio: c.bio,
    // Served through the authenticated document route, never a raw file path.
    photoUrl: hide ? null : (c.documents[0] ? `/api/documents/${c.documents[0].id}` : c.photoUrl),
    location: c.location,
    confidential: c.confidential,
    revealed,
    availability: c.availability,
    seniority: c.seniority,
    salaryMin: c.salaryMin,
    salaryMax: c.salaryMax,
    salaryCurrency: c.salaryCurrency,
    remotePref: c.remotePref,
    strengthScore: c.strengthScore,
    skills: c.skills.map((s) => ({ name: s.skill.name, level: s.level, years: s.years })),
    experiences: c.experiences.map((e) => ({
      title: e.title,
      company: hide ? "Undisclosed company" : e.company,
      startDate: e.startDate,
      endDate: e.endDate,
      current: e.current,
      description: e.description,
    })),
    educations: c.educations.map((e) => ({
      school: hide ? "Undisclosed institution" : e.school,
      degree: e.degree,
      field: e.field,
      endYear: e.endYear,
    })),
    certifications: c.certifications.map((c2) => ({
      name: c2.name,
      issuer: c2.issuer,
      verified: c2.verified,
    })),
    languages: c.languages.map((l) => ({ name: l.name, level: l.level })),
    links: hide ? [] : c.links.map((l) => ({ label: l.label, url: l.url })),
    linkedinUrl: hide ? null : c.linkedinUrl,
  };
}

/**
 * Where a company's logo is served from.
 *
 * An uploaded one wins over the URL column, which is only still read so the
 * seeded companies keep the marks they were given.
 */
export function companyLogo(company: {
  id: string;
  logoData?: Uint8Array | null;
  logoUrl: string | null;
}) {
  return company.logoData ? `/api/company-logo/${company.id}` : company.logoUrl;
}
