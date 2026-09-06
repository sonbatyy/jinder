import { planById, type PlanSpec } from "./plans";
import type { BillingPlan } from "@prisma/client";

/**
 * How many positions a plan lets you run at once.
 *
 * Open roles are what count. A draft costs nothing and blocks nothing, so a
 * free account can write down every position it plans to fill this year and
 * open them one at a time. That is also what onboarding creates, so nobody is
 * stopped at the door by a limit they have not hit yet.
 */
export type RoleAllowance = {
  plan: PlanSpec;
  limit: number;
  open: number;
  remaining: number;
  atLimit: boolean;
  /** One sentence for the button, the banner and the server error alike. */
  reason: string;
};

export function roleAllowance(plan: BillingPlan, openRoles: number): RoleAllowance {
  const spec = planById(plan);
  const limit = spec.includedRoles === "unlimited" ? Number.POSITIVE_INFINITY : spec.includedRoles;
  const remaining = Math.max(0, limit - openRoles);
  const atLimit = openRoles >= limit;

  return {
    plan: spec,
    limit,
    open: openRoles,
    remaining,
    atLimit,
    reason: atLimit
      ? `${spec.name} runs ${limit} open role${limit === 1 ? "" : "s"} at a time, and you have ${openRoles}. Close or pause one, or move up a plan to run more at once. You can still save this as a draft.`
      : Number.isFinite(limit)
        ? `${openRoles} of ${limit} open roles used on ${spec.name}.`
        : `${openRoles} open roles. ${spec.name} has no cap.`,
  };
}
