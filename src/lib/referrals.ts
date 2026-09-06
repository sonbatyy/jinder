import "server-only";
import { db } from "./db";
import { notify } from "./notifications";
import { MIN_STRENGTH_TO_MATCH } from "./profile-strength";
import { referralProgress } from "./referral-math";

export { referralProgress };

/**
 * Referrals, and the one rule behind them.
 *
 * A signup alone earns nothing. The reward lands when the person you referred
 * has a profile good enough to actually be matched, which is the only version
 * of this that cannot be farmed with throwaway accounts.
 *
 * That rule used to be invisible, which made a real referral look broken: the
 * row sat at PENDING, nobody was told what pending needed, and the person who
 * had to do the work never learned they were holding up a reward. Everything
 * here exists to say it out loud on both sides.
 */

export const REFERRAL_BOOST_DAYS = 30;

/**
 * Add a month of Boost without losing what is already on the clock.
 *
 * Overwriting boostUntil meant earning a month while twenty days remained left
 * you with thirty, not fifty. Earned time is added to whatever is there.
 */
export async function grantBoostMonth(userId: string) {
  const profile = await db.candidateProfile.findUnique({
    where: { userId },
    select: { id: true, boostUntil: true },
  });
  if (!profile) return null;

  const now = new Date();
  const from = profile.boostUntil && profile.boostUntil > now ? profile.boostUntil : now;
  const until = new Date(from);
  until.setDate(until.getDate() + REFERRAL_BOOST_DAYS);

  await db.candidateProfile.update({
    where: { id: profile.id },
    data: { boostActive: true, boostUntil: until },
  });
  return until;
}

/** Tells the referrer somebody used their code, before anything is earned. */
export async function notifyReferralSignup(referrerUserId: string, refereeName: string) {
  await notify({
    userId: referrerUserId,
    type: "REFERRAL_REWARD",
    title: `${refereeName} joined with your code`,
    body: `Once their profile reaches ${MIN_STRENGTH_TO_MATCH}% you both get a free month of Boost.`,
    href: "/candidate/referrals",
  });
}

/**
 * Called after every change to a candidate's profile strength. Issues the
 * reward the first time the referred person crosses the bar.
 */
export async function maybeIssueReferralReward(refereeUserId: string, score: number) {
  if (score < MIN_STRENGTH_TO_MATCH) return;
  const referral = await db.referral.findUnique({ where: { refereeId: refereeUserId } });
  if (!referral || referral.rewardIssued) return;

  await db.referral.update({
    where: { id: referral.id },
    data: { status: "REWARDED", rewardIssued: true, qualifiedAt: new Date() },
  });

  for (const userId of [referral.referrerId, refereeUserId]) {
    const until = await grantBoostMonth(userId);
    if (!until) continue;
    await notify({
      userId,
      type: "REFERRAL_REWARD",
      title: "You earned a free month of Boost",
      body:
        userId === refereeUserId
          ? `Your profile cleared ${MIN_STRENGTH_TO_MATCH}%, so you and whoever referred you both got a month. Boost runs until ${until.toLocaleDateString()}.`
          : `Someone you referred finished their profile. Boost runs until ${until.toLocaleDateString()}.`,
      href: "/candidate/referrals",
    });
  }
}

/**
 * The referral this person was signed up under, while it is still pending.
 * Null once it is earned, so the banner disappears the moment it is done.
 */
export async function pendingReferralFor(userId: string, strengthScore: number) {
  const referral = await db.referral.findUnique({
    where: { refereeId: userId },
    include: {
      referrer: { select: { candidateProfile: { select: { fullName: true } } } },
    },
  });
  if (!referral || referral.rewardIssued) return null;

  return {
    referrerName: referral.referrer?.candidateProfile?.fullName ?? "Somebody",
    ...referralProgress(strengthScore),
  };
}

/**
 * The referral this person was signed up under, whatever state it is in.
 *
 * Separate from pendingReferralFor, which stops once it is earned because the
 * banner should. The referrals page wants it either way: signing up with
 * somebody's code is half of a referral, and showing only the half you sent
 * meant a brand new account looked at that page and saw nothing at all.
 */
export async function joinedViaReferral(userId: string) {
  const referral = await db.referral.findUnique({
    where: { refereeId: userId },
    include: {
      referrer: { select: { candidateProfile: { select: { fullName: true } } } },
    },
  });
  if (!referral) return null;

  return {
    referrerName: referral.referrer?.candidateProfile?.fullName ?? "Somebody",
    code: referral.code,
    earned: referral.rewardIssued,
    joinedAt: referral.createdAt,
  };
}
