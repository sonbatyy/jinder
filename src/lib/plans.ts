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
 * Company pricing.
 *
 * It scales on the two things a hiring team actually runs out of: how many
 * jobs it is filling at once, and how many people need to be in the account.
 * A job is a queue, so paying for more jobs is paying to see more people, and
 * the free tier is one job rather than a trial that expires.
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
    tagline: "One job, one seat, no card",
    bestFor: "A founder making their first hire",
    detail:
      "One open job, and the ranked queue of people who fit it. You see the candidates for that job and nobody else, because the queue is the product and one job is one queue. Nothing expires and you are not on a trial: when you are hiring for a second job, you move up.",
    features: [
      "1 open job",
      "1 seat",
      "Ranked queue with the reasoning shown",
      "Chat on every match",
    ],
  },
  {
    id: "STARTER",
    name: "Starter",
    priceMonthly: 249,
    includedSeats: 5,
    extraSeatPrice: 59,
    includedRoles: 3,
    monthlyCredits: 10,
    tagline: "Three jobs, five seats",
    bestFor: "A small team hiring in parallel",
    detail:
      "Three jobs at once, each with its own queue, and five seats so the person running the search and the people doing the interviews are all in the same account. Adds the combined queue across every job you are running, so one person can work all three in one pass.",
    features: [
      "3 open jobs at once",
      "5 seats, then €59 each",
      "One queue across all your jobs",
      "Shortlists shared across the team",
      "10 credits a month",
    ],
  },
  {
    id: "GROWTH",
    name: "Growth",
    priceMonthly: 699,
    includedSeats: 15,
    extraSeatPrice: 49,
    includedRoles: 10,
    monthlyCredits: 40,
    highlight: true,
    tagline: "Ten jobs, fifteen seats",
    bestFor: "A team hiring continuously",
    detail:
      "Ten jobs and fifteen seats, which is where most teams settle once hiring never really stops. This is also the first plan that lets you search the whole of jinder rather than only the queues your jobs produce, which is what you want when you are hiring for something you have not written down yet.",
    features: [
      "10 open jobs at once",
      "15 seats, then €49 each",
      "Search every candidate, not only your queues",
      "Interview scheduling",
      "Funnel analytics per job",
      "Company branding page",
    ],
  },
  {
    id: "SCALE",
    name: "Scale",
    priceMonthly: 1499,
    includedSeats: 40,
    extraSeatPrice: 39,
    includedRoles: "unlimited",
    monthlyCredits: 120,
    tagline: "Every job, forty seats",
    bestFor: "Hiring across several teams at once",
    detail:
      "No cap on open jobs and forty seats, for when different teams are hiring at the same time and nobody should be queueing for a slot. Adds saved searches with alerts, the verticals that separate interns from contract and full time, and audit log export.",
    features: [
      "Unlimited open jobs",
      "40 seats, then €39 each",
      "Search every candidate, not only your queues",
      "Saved searches and alerts",
      "Verticals for interns, contract and full time",
      "Audit log export",
      "Priority support",
    ],
  },
];

/**
 * Searching outside your own queues is a paid capability.
 *
 * The queue is what a job buys you: the people who fit it, ranked, with the
 * reasoning shown. Looking at everybody on jinder is a different product and
 * it is priced like one.
 */
export function canSearchEveryone(plan: BillingPlan) {
  return plan === "GROWTH" || plan === "SCALE";
}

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
