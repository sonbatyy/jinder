import type { Metadata } from "next";
import Link from "next/link";
import { requireCandidate } from "@/lib/auth";
import { db } from "@/lib/db";
import { getRoleDeck, companyLogo } from "@/lib/queries";
import { MIN_STRENGTH_TO_MATCH } from "@/lib/profile-strength";
import { Alert, ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { SwipeDeck } from "./swipe-deck";
import { ReferralBanner } from "@/components/referral-banner";
import { pendingReferralFor } from "@/lib/referrals";
import { SpotMark } from "@/components/illustrations";
import { UndoLast } from "./undo-last";

export const metadata: Metadata = { title: "Discover roles" };

export default async function DiscoverPage() {
  const { profileId, user } = await requireCandidate();
  const [profile, deck] = await Promise.all([
    db.candidateProfile.findUniqueOrThrow({ where: { id: profileId } }),
    getRoleDeck(profileId),
  ]);

  const referral = await pendingReferralFor(user.id, profile.strengthScore);

  const cards = deck.map(({ role, score }) => ({
    id: role.id,
    title: role.title,
    description: role.description,
    company: {
      name: role.company.name,
      logoUrl: companyLogo(role.company),
      description: role.company.description,
      culture: role.company.culture,
      benefits: role.company.benefits,
      verified: role.company.verified,
      industry: role.company.industry,
      sizeLabel: role.company.sizeLabel,
    },
    location: role.location,
    remotePref: role.remotePref,
    seniority: role.seniority,
    salaryMin: role.salaryMin,
    salaryMax: role.salaryMax,
    salaryCurrency: role.salaryCurrency,
    vertical: role.vertical?.name ?? null,
    mustHaves: role.requirements.filter((r) => r.mustHave).map((r) => r.skill.name),
    niceToHaves: role.requirements.filter((r) => !r.mustHave).map((r) => r.skill.name),
    score,
  }));

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Discover roles"
        description="Swipe on whatever you like. Nothing is sent, nobody is told, until both sides say yes."
      />

      {referral ? (
        <div className="mb-5">
          <ReferralBanner {...referral} />
        </div>
      ) : null}

      {profile.strengthScore < MIN_STRENGTH_TO_MATCH ? (
        <div className="mb-5">
          <Alert tone="warn" title={`Your profile is ${profile.strengthScore}% complete`}>
            You need {MIN_STRENGTH_TO_MATCH}% before you can express interest in a role.{" "}
            <Link href="/candidate/profile" className="font-medium underline">
              Finish your profile
            </Link>
            .
          </Alert>
        </div>
      ) : null}

      {cards.length === 0 ? (
        <EmptyState
          icon={<SpotMark kind="clock" />}
          title="That is everyone, for now"
          description="No new roles match you right now. Broaden your preferences or add more skills and check back. New positions arrive daily."
          action={
            <div className="flex flex-col items-center gap-2">
              <ButtonLink href="/candidate/profile">Edit your profile</ButtonLink>
              <UndoLast />
            </div>
          }
        />
      ) : (
        <SwipeDeck cards={cards} canLike={profile.strengthScore >= MIN_STRENGTH_TO_MATCH} />
      )}
    </div>
  );
}
