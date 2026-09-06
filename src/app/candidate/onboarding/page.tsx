import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireCandidate } from "@/lib/auth";
import { db } from "@/lib/db";
import { finishOnboarding } from "../actions";
import { ButtonLink, Card, CardHeader, PageHeader } from "@/components/ui";
import { ProfileUploads } from "../profile/uploads";

export const metadata: Metadata = { title: "Get started" };

/**
 * Attach a CV, then go and write the profile.
 *
 * This used to open with a CV parser that drafted the profile for you. It is
 * gone: the CV is attached as the file you uploaded and nothing is read out of
 * it, so everything on your card is there because you typed it.
 */
export default async function CandidateOnboardingPage() {
  const { profileId } = await requireCandidate();
  const profile = await db.candidateProfile.findUniqueOrThrow({ where: { id: profileId } });

  const documents = await db.candidateDocument.findMany({
    where: { profileId },
    select: { id: true, kind: true, fileName: true, size: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
  const shape = (d: (typeof documents)[number]) => ({
    id: d.id,
    kind: d.kind,
    fileName: d.fileName,
    size: d.size,
    createdAt: d.createdAt.toISOString(),
  });
  const docs = {
    photo: documents.filter((d) => d.kind === "PHOTO").map(shape)[0] ?? null,
    cv: documents.filter((d) => d.kind === "CV").map(shape)[0] ?? null,
  };

  async function skip() {
    "use server";
    await finishOnboarding();
    redirect("/candidate/profile");
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title={`Welcome, ${profile.fullName.split(" ")[0]}`}
        description="Two things and you are matchable. Attach your CV and a photo here, then write the profile itself."
      />

      <ProfileUploads fullName={profile.fullName} photo={docs.photo} cv={docs.cv} />

      <Card>
        <CardHeader
          title="Then the profile"
          description="A headline, your skills and your history. That is what a company is scored against, so it is worth the ten minutes."
        />
        <div className="flex flex-wrap gap-3 p-5">
          <ButtonLink href="/candidate/profile">Write my profile</ButtonLink>
          <form action={skip}>
            <button
              type="submit"
              className="h-10 rounded-full border border-border-strong px-5 text-sm font-semibold transition-colors hover:bg-surface-2"
            >
              Look around first
            </button>
          </form>
        </div>
      </Card>
    </div>
  );
}
