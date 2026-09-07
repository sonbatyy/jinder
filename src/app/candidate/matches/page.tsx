import { companyLogo } from "@/lib/queries";
import type { Metadata } from "next";
import Link from "next/link";
import { requireCandidate } from "@/lib/auth";
import { db } from "@/lib/db";
import { Avatar, Badge, ButtonLink, Card, EmptyState, PageHeader, ScoreRing } from "@/components/ui";
import { SpotMark } from "@/components/illustrations";

export const metadata: Metadata = { title: "Your matches" };

export default async function CandidateMatchesPage() {
  const { profileId } = await requireCandidate();
  const matches = await db.match.findMany({
    where: { candidateId: profileId },
    include: {
      role: { include: { company: true } },
      conversation: {
        include: {
          messages: { orderBy: { createdAt: "desc" }, take: 1 },
          _count: { select: { messages: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Your matches"
        description="Both sides said yes. These conversations are open."
      />

      {matches.length === 0 ? (
        <EmptyState
          icon={<SpotMark kind="heart" />}
          title="Nobody has swiped back yet"
          description="When a company you liked likes you back, the chat opens here."
          action={<ButtonLink href="/candidate/discover">Find roles</ButtonLink>}
        />
      ) : (
        <ul className="space-y-3">
          {matches.map((match) => {
            const last = match.conversation?.messages[0];
            return (
              <li key={match.id}>
                <Link href={`/candidate/matches/${match.id}`} className="block">
                  <Card className="flex items-center gap-4 p-4 transition-colors hover:bg-surface-2">
                    <Avatar name={match.role.company.name} src={companyLogo(match.role.company)} size={48} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-semibold">{match.role.title}</p>
                        {match.role.company.verified ? <Badge tone="ok">verified</Badge> : null}
                      </div>
                      <p className="truncate text-sm text-muted">{match.role.company.name}</p>
                      <p className="mt-0.5 truncate text-sm text-faint">
                        {last ? last.body : "No messages yet. Say hello."}
                      </p>
                    </div>
                    <ScoreRing score={match.scoreAtMatch} size={44} />
                  </Card>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
