import type { BillingPlan } from "@prisma/client";

export type PlanSpec = {
  id: BillingPlan;
  name: string;
  priceMonthly: number;
  includedSeats: number;
  extraSeatPrice: number;
  includedRoles: number | "unlimited";
  /** Credits for surfacing and contacting scarce, high precision profiles. */
  monthlyCredits: number;
  highlight?: boolean;
  tagline: string;
  features: string[];
  /** Shown when the card is opened. */
  detail: string;
  bestFor: string;
};

/**
 * Company pricing. A free tier so a small team can actually run a hire before
 * paying, then paid tiers that scale on the two things that matter: how many
 * open roles you are running, and how many people need a seat.
 */
export const PLANS: PlanSpec[] = [
  {
    id: "FREE",
    name: "Free",
    priceMonthly: 0,
    includedSeats: 1,
    extraSeatPrice: 0,
    includedRoles: 1,
    monthlyCredits: 0,
    tagline: "One role, one seat, no card",
    bestFor: "A founder making their first hire",
    detail:
      "Everything the matching engine does, on a single open role with a single seat. The ranked queue, the explainable score, the full pool toggle and chat on every match are all here. You are not on a trial and nothing expires: when you need a second role or a second person, you move up.",
    features: [
      "1 active role account",
      "1 seat",
      "Ranked queue with match explanations",
      "Chat on every match",
    ],
  },
  {
    id: "STARTER",
    name: "Starter",
    priceMonthly: 149,
    includedSeats: 4,
    extraSeatPrice: 39,
    includedRoles: 2,
    monthlyCredits: 10,
    tagline: "Two roles, four seats",
    bestFor: "A small team hiring in parallel",
    detail:
      "Two open roles at once, each with its own queue and pipeline, and four seats so a recruiter, a hiring manager and an observer can all be in it. Adds shortlists and pipeline stages, plus ten credits a month for the profiles that are genuinely hard to find.",
    features: [
      "2 active role accounts",
      "4 seats, then €39 each",
      "Shortlists and pipeline stages",
      "10 credits a month",
    ],
  },
  {
    id: "GROWTH",
    name: "Growth",
    priceMonthly: 399,
    includedSeats: 8,
    extraSeatPrice: 35,
    includedRoles: 6,
    monthlyCredits: 40,
    highlight: true,
    tagline: "Six roles, eight seats",
    bestFor: "A hiring team running a real pipeline",
    detail:
      "Six roles and eight seats, which is where most teams settle once hiring is continuous rather than occasional. Adds browse across the full pool without a role, interview scheduling, funnel analytics per role and a branding page candidates see on your cards.",
    features: [
      "6 active role accounts",
      "8 seats, then €35 each",
      "Browse across the full pool",
      "Interview scheduling",
      "Funnel analytics per role",
      "Company branding page",
    ],
  },
  {
    id: "SCALE",
    name: "Scale",
    priceMonthly: 899,
    includedSeats: 20,
    extraSeatPrice: 29,
    includedRoles: "unlimited",
    monthlyCredits: 120,
    tagline: "Unlimited roles, twenty seats",
    bestFor: "Hiring across several teams at once",
    detail:
      "No cap on open roles and twenty seats, for when different teams are hiring at the same time and nobody should be queueing for a slot. Adds saved searches with alerts, the verticals that separate interns from contract and full time, and audit log export.",
    features: [
      "Unlimited role accounts",
      "20 seats, then €29 each",
      "Saved searches and alerts",
      "Verticals for interns, contract and full time",
      "Audit log export",
      "Priority support",
    ],
  },
];

export const CANDIDATE_BOOST_PRICE = 9;

/**
 * How many job titles a candidate can be searching for at once.
 *
 * Free is deliberately one: a focused search produces better matches than a
 * scattergun, and it gives Boost something worth paying for beyond queue
 * position. Boost widens the search, so a paying candidate is put in front of
 * more roles rather than merely ahead of other people in the same queue.
 */
export const DESIRED_ROLE_LIMIT = { free: 1, boosted: 5 } as const;

export function desiredRoleLimit(boosted: boolean) {
  return boosted ? DESIRED_ROLE_LIMIT.boosted : DESIRED_ROLE_LIMIT.free;
}

export function planById(id: BillingPlan): PlanSpec {
  return PLANS.find((p) => p.id === id) ?? PLANS[0];
}

/** Credit cost to surface a scarce profile. Scales with how rare it is. */
export function creditCost(matchScore: number, scarce: boolean) {
  if (!scarce) return 0;
  return matchScore >= 85 ? 3 : 2;
}
