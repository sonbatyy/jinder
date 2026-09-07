import type { Metadata } from "next";
import Link from "next/link";
import { requireMembership } from "@/lib/rbac";
import { db } from "@/lib/db";
import { toPublicCandidate, candidateInclude } from "@/lib/queries";
import { Avatar, Badge, ButtonLink, Card, EmptyState, PageHeader, ScoreRing } from "@/components/ui";
import { SpotMark } from "@/components/illustrations";

export const metadata: Metadata = { title: "Matches" };

export default async function CompanyMatchesPage() {
  const ctx = await requireMembership();

  const matches = await db.match.findMany({
    where: { role: { companyId: ctx.company.id } },
    include: {
      candidate: { include: candidateInclude },
      role: true,
      conversation: { include: { messages: { orderBy: { createdAt: "desc" }, take: 1 } } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Matches"
        description="Mutual interest across every role account. Identities are revealed here, even for confidential candidates."
      />

      {matches.length === 0 ? (
        <EmptyState
          icon={<SpotMark kind="heart" />}
          title="Nobody has swiped back yet"
          description="When a candidate you liked likes the role back, the conversation opens here."
          action={<ButtonLink href="/company/roles">Work a queue</ButtonLink>}
        />
      ) : (
        <ul className="space-y-3">
          {matches.map((match) => {
            const person = toPublicCandidate(match.candidate, true);
            const last = match.conversation?.messages[0];
            return (
              <li key={match.id}>
                <Link href={`/company/matches/${match.id}`}>
                  <Card className="flex items-center gap-4 p-4 transition-colors hover:bg-surface-2">
                    <Avatar name={person.displayName} src={person.photoUrl} size={48} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate font-semibold">{person.displayName}</p>
                        <Badge tone="accent">{match.role.title}</Badge>
                        {!last ? <Badge tone="warn">no reply yet</Badge> : null}
                      </div>
                      <p className="truncate text-sm text-muted">{person.headline}</p>
                      <p className="mt-0.5 truncate text-sm text-faint">
                        {last ? last.body : "Nobody has written yet."}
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
