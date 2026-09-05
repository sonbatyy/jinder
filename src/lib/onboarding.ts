import { PLANS, type PlanSpec } from "./plans";

/**
 * What a new company account needs, and which plan covers it.
 *
 * Onboarding asks two questions with a price attached: how many people need a
 * seat, and how many positions you are hiring for. Everything here is pure so
 * the same answer is computed on the server and in the browser.
 */

export function roleCapacity(plan: PlanSpec): number {
  return plan.includedRoles === "unlimited" ? Number.POSITIVE_INFINITY : plan.includedRoles;
}

export function seatCapacity(plan: PlanSpec): number {
  // A plan with paid extra seats has no hard ceiling, you just pay for them.
  return plan.extraSeatPrice > 0 ? Number.POSITIVE_INFINITY : plan.includedSeats;
}

export function planFits(plan: PlanSpec, seats: number, roles: number): boolean {
  return seats <= seatCapacity(plan) && roles <= roleCapacity(plan);
}

/** The cheapest plan that covers this team and this many open positions. */
export function recommendPlan(seats: number, roles: number): PlanSpec {
  return PLANS.find((p) => planFits(p, seats, roles)) ?? PLANS[PLANS.length - 1];
}

export function monthlyTotal(plan: PlanSpec, seats: number): number {
  const extra = Math.max(0, seats - plan.includedSeats);
  return plan.priceMonthly + extra * plan.extraSeatPrice;
}

/** Plain sentence explaining why a plan is or is not enough, for the plan cards. */
export function fitNote(plan: PlanSpec, seats: number, roles: number): string {
  const overSeats = seats > seatCapacity(plan);
  const overRoles = roles > roleCapacity(plan);
  if (overSeats && overRoles)
    return `Covers ${plan.includedSeats} seat${plan.includedSeats === 1 ? "" : "s"} and ${plan.includedRoles} role${plan.includedRoles === 1 ? "" : "s"}, so it is short on both.`;
  if (overSeats) return `Only ${plan.includedSeats} seat${plan.includedSeats === 1 ? "" : "s"}, and you asked for ${seats}.`;
  if (overRoles) return `Only ${plan.includedRoles} open role${plan.includedRoles === 1 ? "" : "s"}, and you listed ${roles}.`;
  const extra = Math.max(0, seats - plan.includedSeats);
  if (extra > 0) return `${plan.includedSeats} seats included, ${extra} extra at €${plan.extraSeatPrice} each.`;
  return "Covers everything you just asked for.";
}
