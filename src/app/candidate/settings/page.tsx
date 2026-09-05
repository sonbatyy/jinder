import type { Metadata } from "next";
import { requireCandidate } from "@/lib/auth";
import { db } from "@/lib/db";
import { flags } from "@/lib/flags";
import { CANDIDATE_BOOST_PRICE } from "@/lib/plans";
import { setPrivacy, toggleBoost } from "../actions";
import { Alert, Badge, Button, Card, CardHeader, PageHeader } from "@/components/ui";
import { ConsentPanel } from "@/components/consent-panel";
import { DangerZone } from "@/components/danger-zone";
import { RANKING_DISCLOSURE } from "@/lib/matching/ranking";

export const metadata: Metadata = { title: "Settings" };

export default async function CandidateSettingsPage() {
  const { profileId, user } = await requireCandidate();
  const profile = await db.candidateProfile.findUniqueOrThrow({ where: { id: profileId } });

  const consents = await db.consentRecord.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });
  const latest = new Map<string, boolean>();
  for (const c of consents) if (!latest.has(c.kind)) latest.set(c.kind, c.granted);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title="Settings" description="Privacy, visibility, and what happens to your data." />

      <Card>
        <CardHeader
          title="Confidential mode"
          description="Look around while you're employed. Revealed automatically when you match."
        />
        <form action={setPrivacy} className="space-y-4 p-5">
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              name="confidential"
              defaultChecked={profile.confidential}
              className="mt-0.5 size-4 accent-[var(--brand)]"
            />
            <span className="text-sm">
              <span className="font-medium">Hide my identity from recruiters</span>
              <span className="mt-0.5 block text-muted">
                Your name, photo, employer names and links are withheld. Skills, seniority and history
                stay visible so matching still works. Everything is revealed to a company the
                moment you both say yes.
              </span>
            </span>
          </label>
          <Button type="submit" size="sm">
            Save visibility
          </Button>
        </form>
      </Card>

      {flags.candidateBoost ? (
        <Card>
          <CardHeader
            title="Boost"
            description={`€${CANDIDATE_BOOST_PRICE}/month. Search five job titles at once instead of one. Your likes also top the recruiter's queue.`}
            action={profile.boostActive ? <Badge tone="brand">Active</Badge> : null}
          />
          <div className="space-y-4 p-5">
            <p className="text-sm text-muted">
              Boost changes where you sit in the queue, not whether you match. Recruiters still see
              your score and can reorder at any time.
              {profile.boostUntil ? ` Renews ${profile.boostUntil.toLocaleDateString()}.` : ""}
            </p>
            <form action={toggleBoost}>
              <Button type="submit" tone={profile.boostActive ? "neutral" : "brand"} size="sm">
                {profile.boostActive ? "Turn boost off" : "Turn boost on"}
              </Button>
            </form>
          </div>
        </Card>
      ) : null}

      <Card>
        <CardHeader title="How ordering works" description="Transparency about assisted by AI ranking." />
        <div className="p-5">
          <Alert tone="accent">{RANKING_DISCLOSURE}</Alert>
        </div>
      </Card>

      <ConsentPanel
        consents={[
          {
            kind: "DATA_PROCESSING",
            label: "Process my data to produce matches",
            body: "Required to use jinder. Withdrawing this closes your account.",
            granted: latest.get("DATA_PROCESSING") ?? true,
            locked: true,
          },
          {
            kind: "AI_RANKING_DISCLOSURE",
            label: "I understand ordering is assisted by AI",
            body: "Scores rank queues; humans decide. You can ask a company how you were scored.",
            granted: latest.get("AI_RANKING_DISCLOSURE") ?? true,
            locked: true,
          },
          {
            kind: "MARKETING",
            label: "Send me product updates",
            body: "Occasional email about new features. Nothing about your matches.",
            granted: latest.get("MARKETING") ?? false,
            locked: false,
          },
        ]}
      />

      <DangerZone />
    </div>
  );
}
