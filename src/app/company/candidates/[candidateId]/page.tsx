import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireMembership, can } from "@/lib/rbac";
import { db } from "@/lib/db";
import {
  candidateInclude,
  roleInclude,
  toCandidateInput,
  toPublicCandidate,
  toRoleInput,
} from "@/lib/queries";
import { scoreMatch } from "@/lib/matching/engine";
import { CandidateCard } from "@/components/candidate-card";
import { BackLink } from "@/components/back-link";
import { Alert, Badge, ButtonLink, PageHeader } from "@/components/ui";
import { addNote } from "../../actions";

export const metadata: Metadata = { title: "Candidate" };

/**
 * One candidate, in full, for a company.
 *
 * Reachable only through a job this company runs. Identity follows the same
 * rule as everywhere else: a confidential candidate stays anonymous until you
 * have matched, and the CV is only attached from that point too. Opening this
 * page is a read the candidate is told about, exactly like opening the card in
 * a queue, because it is the same act.
 */
export default async function CompanyCandidatePage({
  params,
  searchParams,
}: {
  params: Promise<{ candidateId: string }>;
  searchParams: Promise<{ role?: string; from?: string }>;
}) {
  const { candidateId } = await params;
  const sp = await searchParams;
  const ctx = await requireMembership();

  const candidate = await db.candidateProfile.findUnique({
    where: { id: candidateId },
    include: candidateInclude,
  });
  if (!candidate) notFound();

  // Which of this company's jobs to read them against, and whether the company
  // is entitled to see them at all.
  const [match, roles] = await Promise.all([
    db.match.findFirst({
      where: { candidateId, role: { companyId: ctx.company.id } },
      select: { id: true, roleId: true },
    }),
    db.role.findMany({
      where: { companyId: ctx.company.id, kind: "ROLE", status: "OPEN" },
      include: roleInclude,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  if (!match && roles.length === 0) notFound();

  const chosen =
    roles.find((r) => r.id === sp.role) ??
    roles.find((r) => r.id === match?.roleId) ??
    roles[0] ??
    null;

  const score = chosen
    ? scoreMatch(toCandidateInput(candidate), toRoleInput(chosen))
    : { score: candidate.strengthScore, eligible: true, blockers: [], breakdown: [] };

  const person = toPublicCandidate(candidate, !!match);
  const backHref = sp.from === "match" && match ? `/company/matches/${match.id}` : "/company/browse";
  const backLabel = sp.from === "match" && match ? "The conversation" : "Find candidates";

  return (
    <div className="mx-auto max-w-3xl">
      <BackLink href={backHref} label={backLabel} />
      <PageHeader
        title={person.displayName}
        description={
          chosen
            ? `Scored against ${chosen.title}, which is the job they fit best of the ones you are running.`
            : "You are matched with this person."
        }
        action={match ? <ButtonLink href={`/company/matches/${match.id}`} size="sm">Open the chat</ButtonLink> : null}
      />

      {person.confidential && !person.revealed ? (
        <div className="mb-5">
          <Alert tone="neutral" title="Confidential candidate">
            Their name, photo, employers and links stay hidden until you both say yes. Everything the
            score is built from is here.
          </Alert>
        </div>
      ) : null}

      <CandidateCard
        candidate={person}
        score={score}
        expanded
        badges={
          <>
            {match ? <Badge tone="ok">matched</Badge> : null}
            {chosen ? <Badge tone="trust">for {chosen.title}</Badge> : null}
          </>
        }
        actions={
          can(ctx.role, "candidate.note") && chosen ? (
            <form action={addNote} className="flex gap-2">
              <input type="hidden" name="roleId" value={match?.roleId ?? chosen.id} />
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
    </div>
  );
}
