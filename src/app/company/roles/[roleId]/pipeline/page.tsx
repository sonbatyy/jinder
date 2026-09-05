import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMembership, can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { candidateInclude, toPublicCandidate } from "@/lib/queries";
import { addNote, moveCard } from "../../../actions";
import { Alert, Avatar, Badge, ButtonLink, Card, EmptyState, PageHeader } from "@/components/ui";
import type { PipelineStage } from "@prisma/client";

export const metadata: Metadata = { title: "Pipeline" };

const STAGES: { key: PipelineStage; label: string }[] = [
  { key: "NEW", label: "New" },
  { key: "REVIEWING", label: "Reviewing" },
  { key: "CHATTING", label: "Chatting" },
  { key: "INTERVIEW", label: "Interview" },
  { key: "OFFER", label: "Offer" },
  { key: "CLOSED", label: "Closed" },
];

export default async function PipelinePage({ params }: { params: Promise<{ roleId: string }> }) {
  const { roleId } = await params;
  const ctx = await requireMembership();

  const role = await db.role.findFirst({ where: { id: roleId, companyId: ctx.company.id } });
  if (!role) notFound();

  const cards = await db.pipelineCard.findMany({
    where: { roleId },
    include: {
      candidate: { include: candidateInclude },
      notes: { include: { author: true }, orderBy: { createdAt: "desc" }, take: 3 },
    },
    orderBy: { updatedAt: "desc" },
  });

  const matches = await db.match.findMany({ where: { roleId }, select: { candidateId: true, id: true } });
  const matchByCandidate = new Map(matches.map((m) => [m.candidateId, m.id]));

  const canMove = can(ctx.role, "pipeline.move");
  const canReadNotes = can(ctx.role, "candidate.noteRead");

  return (
    <div className="space-y-5">
      <PageHeader
        title={`${role.title} pipeline`}
        description="Move people through the stages. Everything here is logged against your name."
        action={
          <ButtonLink href={`/company/browse?role=${roleId}`} tone="neutral" size="sm">
            Back to queue
          </ButtonLink>
        }
      />

      {!canReadNotes ? (
        <Alert tone="neutral">Internal notes are hidden from viewers.</Alert>
      ) : null}

      {cards.length === 0 ? (
        <EmptyState
          icon="▤"
          title="Nothing in the pipeline"
          description="Shortlist or express interest in someone from the queue and they'll show up here."
          action={<ButtonLink href={`/company/browse?role=${roleId}`}>Open the queue</ButtonLink>}
        />
      ) : (
        <div className="scroll-thin grid gap-4 overflow-x-auto md:grid-cols-2 xl:grid-cols-3">
          {STAGES.map((stage) => {
            const inStage = cards.filter((c) => c.stage === stage.key);
            return (
              <section key={stage.key} className="min-w-0">
                <div className="mb-2 flex items-center justify-between px-1">
                  <h2 className="text-sm font-semibold">{stage.label}</h2>
                  <span className="text-xs text-faint">{inStage.length}</span>
                </div>
                <div className="space-y-3">
                  {inStage.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-border px-3 py-6 text-center text-xs text-faint">
                      Empty
                    </p>
                  ) : (
                    inStage.map((card) => {
                      const matchId = matchByCandidate.get(card.candidateId);
                      const person = toPublicCandidate(card.candidate, !!matchId);
                      return (
                        <Card key={card.id} className="p-4">
                          <div className="flex items-start gap-3">
                            <Avatar name={person.displayName} src={person.photoUrl} size={36} />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold">{person.displayName}</p>
                              <p className="truncate text-xs text-muted">{person.headline}</p>
                            </div>
                            {card.shortlisted ? <Badge tone="accent">★</Badge> : null}
                          </div>

                          {canReadNotes && card.notes.length ? (
                            <ul className="mt-3 space-y-1.5 border-t border-border pt-3">
                              {card.notes.map((note) => (
                                <li key={note.id} className="text-xs">
                                  <span className="text-faint">
                                    {note.author.title || note.author.role.toLowerCase()}:{" "}
                                  </span>
                                  <span className="text-muted">{note.body}</span>
                                </li>
                              ))}
                            </ul>
                          ) : null}

                          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                            {matchId ? (
                              <Link
                                href={`/company/matches/${matchId}`}
                                className="text-xs font-medium text-accent hover:underline"
                              >
                                Open chat
                              </Link>
                            ) : null}
                            {canMove ? (
                              <form action={moveCard} className="ml-auto flex items-center gap-1">
                                <input type="hidden" name="roleId" value={roleId} />
                                <input type="hidden" name="candidateId" value={card.candidateId} />
                                <select
                                  name="stage"
                                  defaultValue={card.stage}
                                  className="h-7 rounded-lg border border-border bg-surface px-1.5 text-xs"
                                >
                                  {STAGES.map((s) => (
                                    <option key={s.key} value={s.key}>
                                      {s.label}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="submit"
                                  className="h-7 rounded-lg border border-border-strong px-2 text-xs font-medium hover:bg-surface-2"
                                >
                                  Move
                                </button>
                              </form>
                            ) : null}
                          </div>

                          {can(ctx.role, "candidate.note") ? (
                            <form action={addNote} className="mt-2 flex gap-1.5">
                              <input type="hidden" name="roleId" value={roleId} />
                              <input type="hidden" name="candidateId" value={card.candidateId} />
                              <input
                                name="body"
                                placeholder="Add an internal note…"
                                className="h-8 flex-1 rounded-lg border border-border bg-surface px-2 text-xs"
                              />
                              <button
                                type="submit"
                                className="h-8 rounded-lg border border-border-strong px-2 text-xs font-medium hover:bg-surface-2"
                              >
                                Note
                              </button>
                            </form>
                          ) : null}
                        </Card>
                      );
                    })
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
