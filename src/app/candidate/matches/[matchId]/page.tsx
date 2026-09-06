import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { loadMatchContext, markConversationRead } from "@/lib/chat-actions";
import { db } from "@/lib/db";
import { candidateInclude, roleInclude, toCandidateInput, toRoleInput, companyLogo } from "@/lib/queries";
import { scoreMatch } from "@/lib/matching/engine";
import { Chat } from "@/components/chat";
import { MatchExplanation } from "@/components/match-explanation";
import { Badge, Card, CardHeader } from "@/components/ui";
import { formatSalary } from "@/lib/currencies";

export const metadata: Metadata = { title: "Conversation" };

export default async function CandidateMatchPage({
  params,
}: {
  params: Promise<{ matchId: string }>;
}) {
  const { matchId } = await params;
  const ctx = await loadMatchContext(matchId);
  if (!ctx || ctx.side !== "CANDIDATE" || !ctx.match.conversation) notFound();

  await markConversationRead(matchId);

  const [candidate, role] = await Promise.all([
    db.candidateProfile.findUniqueOrThrow({ where: { id: ctx.match.candidateId }, include: candidateInclude }),
    db.role.findUniqueOrThrow({ where: { id: ctx.match.roleId }, include: roleInclude }),
  ]);
  const score = scoreMatch(toCandidateInput(candidate), toRoleInput(role));

  const senderIds = [...new Set(ctx.match.conversation.messages.map((m) => m.senderId))];
  const members = await db.companyMember.findMany({
    where: { userId: { in: senderIds }, companyId: role.companyId },
    select: { userId: true, title: true, role: true },
  });
  const memberLabel = new Map(members.map((m) => [m.userId, m.title || m.role.toLowerCase()]));

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
      <div className="min-w-0">
        <Link href="/candidate/matches" className="mb-3 inline-block text-sm text-muted hover:text-text">
          ← All matches
        </Link>
        <Chat
          matchId={matchId}
          conversationId={ctx.match.conversation.id}
          counterpartName={role.company.name}
          counterpartSub={`${role.title}${role.location ? ` · ${role.location}` : ""}`}
          counterpartPhoto={companyLogo(role.company)}
          side="CANDIDATE"
          canSend
          canPropose={false}
          meetings={ctx.match.meetings.map((m) => ({
            id: m.id,
            type: m.type,
            scheduledAt: m.scheduledAt.toISOString(),
            durationMin: m.durationMin,
            location: m.location,
            videoUrl: m.videoUrl,
            status: m.status,
          }))}
          messages={ctx.match.conversation.messages.map((m) => ({
            id: m.id,
            body: m.body,
            type: m.type,
            mine: m.senderId === ctx.user.id,
            senderLabel: memberLabel.get(m.senderId) ?? role.company.name,
            createdAt: m.createdAt.toISOString(),
          }))}
        />
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24">
        <Card>
          <CardHeader title={role.title} description={`${role.company.name}${role.location ? ` · ${role.location}` : ""}`} />
          <div className="space-y-3 p-5 text-sm">
            <div className="flex flex-wrap gap-1.5">
              <Badge tone="accent">{role.seniority.toLowerCase()}</Badge>
              <Badge>{role.remotePref.toLowerCase()}</Badge>
              {role.vertical ? <Badge>{role.vertical.name}</Badge> : null}
            </div>
            {role.salaryMin || role.salaryMax ? (
              <p className="font-medium">
                {formatSalary(role.salaryMin, role.salaryMax, role.salaryCurrency)}
              </p>
            ) : null}
            {role.description ? <p className="leading-relaxed text-muted">{role.description}</p> : null}
          </div>
        </Card>

        <Card>
          <CardHeader title="Why you matched" description="The same breakdown the recruiter sees." />
          <div className="p-5">
            <MatchExplanation score={score} compact />
          </div>
        </Card>
      </aside>
    </div>
  );
}
