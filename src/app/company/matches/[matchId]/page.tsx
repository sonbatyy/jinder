import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadMatchContext, markConversationRead } from "@/lib/chat-actions";
import { db } from "@/lib/db";
import { candidateInclude, roleInclude, toCandidateInput, toPublicCandidate, toRoleInput } from "@/lib/queries";
import { scoreMatch } from "@/lib/matching/engine";
import { can, ROLE_LABELS } from "@/lib/rbac";
import { Chat } from "@/components/chat";
import { addNote } from "../../actions";
import { BackLink } from "@/components/back-link";
import { Avatar, ButtonLink, Card, ScoreRing } from "@/components/ui";

export const metadata: Metadata = { title: "Conversation" };

export default async function CompanyMatchPage({
  params,
}: {
  params: Promise<{ matchId: string }>;
}) {
  const { matchId } = await params;
  const ctx = await loadMatchContext(matchId);
  if (!ctx || ctx.side !== "COMPANY" || !ctx.match.conversation || !ctx.membership) notFound();

  await markConversationRead(matchId);

  const [candidate, role] = await Promise.all([
    db.candidateProfile.findUniqueOrThrow({ where: { id: ctx.match.candidateId }, include: candidateInclude }),
    db.role.findUniqueOrThrow({ where: { id: ctx.match.roleId }, include: roleInclude }),
  ]);

  // Matched, so identity is revealed even in confidential mode.
  const person = toPublicCandidate(candidate, true);
  const score = scoreMatch(toCandidateInput(candidate), toRoleInput(role));

  const senderIds = [...new Set(ctx.match.conversation.messages.map((m) => m.senderId))];
  const members = await db.companyMember.findMany({
    where: { userId: { in: senderIds }, companyId: role.companyId },
    select: { userId: true, title: true, role: true },
  });
  const labels = new Map(members.map((m) => [m.userId, m.title || ROLE_LABELS[m.role]]));

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
      <div className="min-w-0">
        <BackLink href="/company/matches" label="All matches" />
        <Chat
          matchId={matchId}
          conversationId={ctx.match.conversation.id}
          counterpartName={person.displayName}
          counterpartSub={`${person.headline || "Candidate"} · ${role.title}`}
          counterpartPhoto={person.photoUrl}
          side="COMPANY"
          canSend={ctx.canSend}
          canPropose={can(ctx.membership.role, "meeting.propose")}
          readOnlyReason={`Your role (${ROLE_LABELS[ctx.membership.role]}) is read only on conversations.`}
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
            senderLabel: labels.get(m.senderId) ?? person.displayName,
            createdAt: m.createdAt.toISOString(),
          }))}
        />
      </div>

      {/*
        A summary and a way to the whole thing, rather than the whole thing.
        The full card beside a conversation meant reading somebody's entire
        history while trying to write them a sentence, and the two do not
        belong on the same screen.
      */}
      <aside className="space-y-4 lg:sticky lg:top-24">
        <Card className="p-5">
          <div className="flex items-start gap-3">
            <Avatar name={person.displayName} src={person.photoUrl} size={48} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{person.displayName}</p>
              <p className="truncate text-sm text-muted">{person.headline}</p>
            </div>
            <ScoreRing score={score.score} size={44} label={`${score.score} out of 100`} />
          </div>

          <p className="mt-3 text-sm text-muted">
            Matched on <span className="font-medium text-text">{role.title}</span>.
          </p>

          <ButtonLink
            href={`/company/candidates/${candidate.id}?role=${role.id}&from=match`}
            tone="neutral"
            size="sm"
            className="mt-4 w-full"
          >
            See the full profile
          </ButtonLink>
        </Card>

        {can(ctx.membership.role, "candidate.note") ? (
          <Card className="p-5">
            <p className="text-sm font-medium">Note for your team</p>
            <p className="mt-0.5 text-sm text-muted">Only your team sees this, never the candidate.</p>
            <form action={addNote} className="mt-3 flex gap-2">
              <input type="hidden" name="roleId" value={role.id} />
              <input type="hidden" name="candidateId" value={candidate.id} />
              <input
                name="body"
                placeholder="What you took from the conversation…"
                className="h-9 flex-1 rounded-xl border border-border bg-surface px-3 text-sm"
              />
              <button
                type="submit"
                className="h-9 rounded-xl border border-border-strong px-3 text-sm font-medium hover:bg-surface-2"
              >
                Save
              </button>
            </form>
          </Card>
        ) : null}
      </aside>
    </div>
  );
}
