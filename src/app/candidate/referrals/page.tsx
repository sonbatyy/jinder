import type { Metadata } from "next";
import { requireCandidate } from "@/lib/auth";
import { db } from "@/lib/db";
import { Badge, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { CopyField } from "@/components/copy-field";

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

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Referrals"
        description="Refer someone. When their profile reaches 50%, you both get a free month of Boost."
      />

      <Card>
        <CardHeader title="Your code" description="Share the link and the code is filled in for them." />
        <div className="space-y-4 p-5">
          <CopyField label="Referral code" value={profile.referralCode} mono />
          <CopyField
            label="Invite link"
            value={`${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/signup?ref=${profile.referralCode}`}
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
            {referrals.map((r) => (
              <li key={r.id} className="flex items-center gap-4 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {r.referee?.candidateProfile?.fullName ?? "Pending signup"}
                  </p>
                  <p className="text-sm text-muted">
                    Joined {r.referee?.createdAt.toLocaleDateString() ?? "not yet"}
                    {r.referee?.candidateProfile
                      ? ` · profile ${r.referee.candidateProfile.strengthScore}%`
                      : ""}
                  </p>
                </div>
                <Badge tone={r.status === "REWARDED" ? "ok" : r.status === "QUALIFIED" ? "accent" : "neutral"}>
                  {r.status.toLowerCase()}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
