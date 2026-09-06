import type { Metadata } from "next";
import { requireCandidate } from "@/lib/auth";
import { db } from "@/lib/db";
import { Badge, Card, CardHeader, EmptyState, Meter, PageHeader } from "@/components/ui";
import { CopyField } from "@/components/copy-field";
import { boostState } from "@/lib/boost";
import { referralProgress } from "@/lib/referrals";
import { MIN_STRENGTH_TO_MATCH } from "@/lib/profile-strength";

export const metadata: Metadata = { title: "Referrals" };

export default async function ReferralsPage() {
  const { profileId, user } = await requireCandidate();
  const profile = await db.candidateProfile.findUniqueOrThrow({ where: { id: profileId } });

  const referrals = await db.referral.findMany({
    where: { referrerId: user.id },
    include: {
      referee: {
        select: { createdAt: true, candidateProfile: { select: { fullName: true, strengthScore: true } } },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const rewarded = referrals.filter((r) => r.rewardIssued).length;
  const boost = boostState(profile);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Referrals"
        description={`Refer someone. The moment their profile reaches ${MIN_STRENGTH_TO_MATCH}%, you both get a free month of Boost, added to whatever you already have.`}
      />

      {boost.active ? (
        <div className="rounded-2xl border border-[var(--accent)]/30 bg-accent-soft px-5 py-4">
          <p className="font-semibold text-accent">
            ♥ Boost is on, {boost.daysLeft} day{boost.daysLeft === 1 ? "" : "s"} left
          </p>
          <p className="mt-0.5 text-sm text-muted">
            {boost.until ? `Runs until ${boost.until.toLocaleDateString()}. ` : ""}
            Every month you earn here is added on the end, never instead of.
          </p>
        </div>
      ) : null}

      <Card>
        <CardHeader title="Your code" description="Share the link and the code is filled in for them." />
        <div className="space-y-4 p-5">
          <CopyField label="Referral code" value={profile.referralCode} mono />
          <CopyField
            label="Invite link"
            value={`${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3002"}/signup?ref=${profile.referralCode}`}
          />
          <div className="flex gap-6 text-sm">
            <div>
              <p className="text-2xl font-semibold tabular-nums">{referrals.length}</p>
              <p className="text-muted">invited</p>
            </div>
            <div>
              <p className="text-2xl font-semibold tabular-nums">{rewarded}</p>
              <p className="text-muted">free months earned</p>
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title="Who you've referred" />
        {referrals.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon="→"
              title="Nobody yet"
              description="Send your link to someone whose next role you'd want to hear about."
            />
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {referrals.map((r) => {
              const score = r.referee?.candidateProfile?.strengthScore ?? 0;
              const progress = referralProgress(score);
              return (
                <li key={r.id} className="px-5 py-4">
                  <div className="flex items-center gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">
                        {r.referee?.candidateProfile?.fullName ?? "Not signed up yet"}
                      </p>
                      <p className="text-sm text-muted">
                        Joined {r.referee?.createdAt.toLocaleDateString() ?? "not yet"}
                      </p>
                    </div>
                    <Badge tone={r.rewardIssued ? "ok" : "neutral"}>
                      {r.rewardIssued ? "month earned" : "waiting on them"}
                    </Badge>
                  </div>

                  {/*
                    The whole point of the pending state, spelled out. It used
                    to say "pending" and nothing else, which is why a real
                    referral looked like it had failed.
                  */}
                  {!r.rewardIssued && r.referee?.candidateProfile ? (
                    <div className="mt-3">
                      <Meter value={Math.round((score / progress.needed) * 100)} />
                      <p className="mt-1.5 text-sm text-muted">
                        Their profile is {score}% complete. {progress.remaining} more point
                        {progress.remaining === 1 ? "" : "s"} and you both get a month. Nudge them.
                      </p>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
