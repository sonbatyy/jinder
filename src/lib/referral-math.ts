import { MIN_STRENGTH_TO_MATCH } from "./profile-strength";

/**
 * How far the referred person is from earning both of you a month.
 *
 * Split out from lib/referrals.ts so the rule can be tested and rendered in a
 * client component without dragging the database in behind it.
 */
export function referralProgress(strengthScore: number) {
  return {
    score: strengthScore,
    needed: MIN_STRENGTH_TO_MATCH,
    remaining: Math.max(0, MIN_STRENGTH_TO_MATCH - strengthScore),
    qualified: strengthScore >= MIN_STRENGTH_TO_MATCH,
  };
}
