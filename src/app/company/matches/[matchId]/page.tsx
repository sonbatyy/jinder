import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { loadMatchContext, markConversationRead } from "@/lib/chat-actions";
import { db } from "@/lib/db";
import { candidateInclude, roleInclude, toCandidateInput, toPublicCandidate, toRoleInput } from "@/lib/queries";
import { scoreMatch } from "@/lib/matching/engine";
import { can, ROLE_LABELS } from "@/lib/rbac";
import { Chat } from "@/components/chat";
import { CandidateCard } from "@/components/candidate-card";
import { addNote } from "../../actions";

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
        <Link href="/company/matches" className="mb-3 inline-block text-sm text-muted hover:text-text">
          ← All matches
        </Link>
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

      <aside className="space-y-4 lg:sticky lg:top-24">
        <CandidateCard
          candidate={person}
          score={score}
          actions={
            can(ctx.membership.role, "candidate.note") ? (
              <form action={addNote} className="flex gap-2">
                <input type="hidden" name="roleId" value={role.id} />
                <input type="hidden" name="candidateId" value={candidate.id} />
                <input
                  name="body"
                  placeholder="Internal note for the team…"
                  className="h-9 flex-1 rounded-xl border border-border bg-surface px-3 text-sm"
                />
                <button
                  type="submit"
                  className="h-9 rounded-xl border border-border-strong px-3 text-sm font-medium hover:bg-surface-2"
                >
                  Save
                </button>
              </form>
            ) : null
          }
        />
      </aside>
    </div>
  );
}
