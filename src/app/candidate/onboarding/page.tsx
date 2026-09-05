import type { Metadata } from "next";
import { requireCandidate } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { OnboardingFlow } from "./flow";

export const metadata: Metadata = { title: "Get started" };

export default async function CandidateOnboardingPage() {
  const { profileId } = await requireCandidate();
  const profile = await db.candidateProfile.findUniqueOrThrow({ where: { id: profileId } });

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title={`Welcome, ${profile.fullName.split(" ")[0]}`}
        description="Two minutes now saves you every application form later. Start with your CV. We fill in what we can and you correct the rest."
      />
      <OnboardingFlow parserName={process.env.CV_PARSER === "anthropic" ? "AI" : "built-in"} />
    </div>
  );
}
