import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMembership, can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { candidateInclude, toPublicCandidate } from "@/lib/queries";
import { HIRING_STEPS, stageFor, stepOf, type HiringStep } from "@/lib/hiring-steps";
import { addNote, moveCard } from "../../../actions";
import { Alert, Avatar, Badge, ButtonLink, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { BackLink } from "@/components/back-link";
import { SpotMark } from "@/components/illustrations";

export const metadata: Metadata = { title: "Shortlist" };

export default async function ShortlistPage({ params }: { params: Promise<{ roleId: string }> }) {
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

  const canMove = can(ctx.role, "shortlist.move");
  const canReadNotes = can(ctx.role, "candidate.noteRead");

  const rows = cards.map((card) => {
    const matchId = matchByCandidate.get(card.candidateId) ?? null;
    return { card, matchId, step: stepOf(card.stage, !!matchId) };
  });

  return (
    <div className="space-y-5">
      <BackLink href="/company/roles" label="All jobs" />
      <PageHeader
        title={`${role.title} shortlist`}
        description="Everybody you said yes to for this role, and where each of them stands."
        action={
          <ButtonLink href={`/company/browse?role=${roleId}`} tone="neutral" size="sm">
            Find more people
          </ButtonLink>
        }
      />

      <Card>
        <CardHeader
          title="How somebody moves along"
          description="Two of the three happen on their own. You only ever decide the last one."
        />
        <ol className="grid gap-3 p-5 sm:grid-cols-3">
          {HIRING_STEPS.map((s, i) => (
            <li key={s.key} className="rounded-xl bg-surface-2 p-4">
              <div className="flex items-center gap-2">
                <span className="flex size-6 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent">
                  {i + 1}
                </span>
                <p className="font-semibold">{s.label}</p>
              </div>
              <p className="mt-1.5 text-sm text-muted">{s.blurb}</p>
            </li>
          ))}
        </ol>
      </Card>

      {!canReadNotes ? <Alert tone="neutral">Internal notes are hidden from observers.</Alert> : null}

      {rows.length === 0 ? (
        <EmptyState
          icon={<SpotMark kind="heart" />}
          title="Nobody on the shortlist yet"
          description="Say yes to somebody in the queue and they land here, waiting on their answer."
          action={<ButtonLink href={`/company/browse?role=${roleId}`}>Open the queue</ButtonLink>}
        />
      ) : (
        HIRING_STEPS.map((step) => {
          const inStep = rows.filter((r) => r.step === step.key);
          if (!inStep.length) return null;
          return (
            <section key={step.key} className="space-y-3">
              <div className="flex items-baseline gap-2">
                <h2 className="text-base font-semibold">{step.label}</h2>
                <span className="text-sm text-faint">
                  {inStep.length} {inStep.length === 1 ? "person" : "people"}
                </span>
              </div>

              <div className="grid gap-3 lg:grid-cols-2">
                {inStep.map(({ card, matchId, step: current }) => {
                  const person = toPublicCandidate(card.candidate, !!matchId);
                  return (
                    <Card key={card.id} className="p-4">
                      <div className="flex items-start gap-3">
                        <Avatar name={person.displayName} src={person.photoUrl} size={40} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold">{person.displayName}</p>
                          <p className="truncate text-sm text-muted">{person.headline}</p>
                        </div>
                        {matchId ? <Badge tone="accent">matched</Badge> : null}
                      </div>

                      {canReadNotes && card.notes.length ? (
                        <ul className="mt-3 space-y-1.5 border-t border-border pt-3">
                          {card.notes.map((note) => (
                            <li key={note.id} className="text-xs">
                              <span className="text-faint">
                                {note.author.title || note.author.role.toLowerCase().replace("_", " ")}:{" "}
                              </span>
                              <span className="text-muted">{note.body}</span>
                            </li>
                          ))}
                        </ul>
                      ) : null}

                      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-border pt-3">
                        {matchId ? (
                          <Link
                            href={`/company/matches/${matchId}`}
                            className="text-sm font-medium text-accent hover:underline"
                          >
                            Open the conversation
                          </Link>
                        ) : (
                          <span className="text-sm text-faint">Waiting on their answer</span>
                        )}

                        {canMove ? (
                          <StepButton
                            roleId={roleId}
                            candidateId={card.candidateId}
                            to={current === "DONE" ? "SAVED" : "DONE"}
                            label={current === "DONE" ? "Put back" : "Mark done"}
                          />
                        ) : null}
                      </div>

                      {can(ctx.role, "candidate.note") ? (
                        <form action={addNote} className="mt-2 flex gap-1.5">
                          <input type="hidden" name="roleId" value={roleId} />
                          <input type="hidden" name="candidateId" value={card.candidateId} />
                          <input
                            name="body"
                            placeholder="Note for your team…"
                            className="h-9 flex-1 rounded-xl border border-border bg-surface px-3 text-sm"
                          />
                          <button
                            type="submit"
                            className="h-9 rounded-xl border border-border-strong px-3 text-sm font-medium hover:bg-surface-2"
                          >
                            Save
                          </button>
                        </form>
                      ) : null}
                    </Card>
                  );
                })}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}

function StepButton({
  roleId,
  candidateId,
  to,
  label,
}: {
  roleId: string;
  candidateId: string;
  to: HiringStep;
  label: string;
}) {
  return (
    <form action={moveCard} className="ml-auto">
      <input type="hidden" name="roleId" value={roleId} />
      <input type="hidden" name="candidateId" value={candidateId} />
      <input type="hidden" name="stage" value={stageFor(to)} />
      <button
        type="submit"
        className="h-8 rounded-full border border-border-strong px-3 text-sm font-medium hover:bg-surface-2"
      >
        {label}
      </button>
    </form>
  );
}
