import type { Metadata } from "next";
import { requireMembership, can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { candidateInclude, getRoleQueue, toPublicCandidate } from "@/lib/queries";
import { MIN_STRENGTH_TO_MATCH } from "@/lib/profile-strength";
import { RANKING_DISCLOSURE, SORT_MODES, type SortMode } from "@/lib/matching/ranking";
import { CandidateCard } from "@/components/candidate-card";
import { Badge, EmptyState, PageHeader } from "@/components/ui";
import { BrowseFilters } from "./filters";
import { SaveActions } from "./save-actions";
import { QueueList } from "../roles/[roleId]/queue/queue-list";
import type { Prisma } from "@prisma/client";

export const metadata: Metadata = { title: "Find candidates" };

/**
 * One place to look at people.
 *
 * With no role selected this is every candidate who can be matched, filtered however you
 * like. Pick a role from the same control and it becomes that role's ranked
 * queue, with scores and the swipe actions, without going anywhere else.
 * Browsing and working a queue were two pages doing one job.
 */
export default async function BrowsePage({
  searchParams,
}: {
  searchParams: Promise<{
    role?: string;
    q?: string;
    skills?: string;
    location?: string;
    seniority?: string;
    remote?: string;
    availability?: string;
    workType?: string;
    sort?: string;
    pool?: string;
    reviewed?: string;
  }>;
}) {
  const sp = await searchParams;
  const ctx = await requireMembership();

  const roles = await db.role.findMany({
    where: { companyId: ctx.company.id, kind: "ROLE" },
    select: { id: true, title: true, status: true },
    orderBy: { createdAt: "desc" },
  });

  const selected = sp.role && roles.some((r) => r.id === sp.role) ? sp.role : null;

  // ---------------------------------------------------------- role selected
  if (selected) {
    const sort = (SORT_MODES.find((m) => m.value === sp.sort)?.value ?? "recommended") as SortMode;
    const { role, entries, hiddenCount } = await getRoleQueue(selected, {
      sort,
      fullPool: sp.pool === "all",
      includeSwiped: sp.reviewed === "1",
    });

    const matchedIds = new Set(entries.filter((e) => e.matched).map((e) => e.candidate.id));
    const items = entries.map((entry) => ({
      candidate: toPublicCandidate(entry.candidate, matchedIds.has(entry.candidate.id)),
      score: entry.score,
      likedYou: !!entry.likedAt,
      boosted: entry.boosted,
      matched: entry.matched,
      shortlisted: entry.card?.shortlisted ?? false,
      stage: entry.card?.stage ?? null,
    }));

    return (
      <div className="space-y-5">
        <PageHeader
          title="Find candidates"
          description={`Ranked for ${role.title}. Strongest fit first, and you can reorder or open everyone at any time.`}
        />

        <BrowseFilters
          initial={sp}
          roles={roles}
          selectedRole={selected}
          sort={sort}
          fullPool={sp.pool === "all"}
          includeReviewed={sp.reviewed === "1"}
          hiddenCount={hiddenCount}
        />

        <p className="text-sm text-muted">
          {items.length} candidate{items.length === 1 ? "" : "s"}
        </p>
        <p className="-mt-3 text-xs leading-relaxed text-faint">{RANKING_DISCLOSURE}</p>

        {items.length === 0 ? (
          <EmptyState
            icon="◷"
            title="Nobody in this view"
            description={
              hiddenCount > 0
                ? `${hiddenCount} candidates sit below this role's bar. Turn on everyone to see and judge them yourself.`
                : "No candidates match this role yet. Loosen a must have, or check back as new profiles arrive."
            }
          />
        ) : (
          <QueueList roleId={selected} items={items} canSwipe={can(ctx.role, "candidate.swipe")} />
        )}
      </div>
    );
  }

  // ---------------------------------------------------------- whole pool
  const skillNames = (sp.skills ?? "").split(",").map((s) => s.trim()).filter(Boolean);

  const where: Prisma.CandidateProfileWhereInput = {
    strengthScore: { gte: MIN_STRENGTH_TO_MATCH },
    user: { status: "ACTIVE" },
    ...(sp.availability ? { availability: sp.availability as never } : {}),
    ...(sp.seniority ? { seniority: sp.seniority as never } : {}),
    ...(sp.remote ? { remotePref: sp.remote as never } : {}),
    ...(sp.workType ? { workTypes: { has: sp.workType as never } } : {}),
    ...(sp.location ? { location: { contains: sp.location, mode: "insensitive" } } : {}),
    ...(sp.q
      ? {
          OR: [
            { headline: { contains: sp.q, mode: "insensitive" } },
            { bio: { contains: sp.q, mode: "insensitive" } },
            { desiredRoles: { has: sp.q } },
            { experiences: { some: { title: { contains: sp.q, mode: "insensitive" } } } },
          ],
        }
      : {}),
    ...(skillNames.length
      ? {
          AND: skillNames.map((name) => ({
            skills: { some: { skill: { name: { equals: name, mode: "insensitive" as const } } } },
          })),
        }
      : {}),
  };

  const openRoles = roles.filter((r) => r.status === "OPEN");
  const browseRole = await db.role.findFirst({
    where: { companyId: ctx.company.id, kind: "BROWSE" },
    select: { id: true },
  });
  const savedCards = browseRole
    ? await db.pipelineCard.findMany({
        where: { roleId: browseRole.id, shortlisted: true },
        select: { candidateId: true },
      })
    : [];
  const savedIds = new Set(savedCards.map((c) => c.candidateId));

  const [candidates, matched] = await Promise.all([
    db.candidateProfile.findMany({
      where,
      include: candidateInclude,
      take: 60,
      orderBy: { strengthScore: "desc" },
    }),
    db.match.findMany({
      where: { role: { companyId: ctx.company.id } },
      select: { candidateId: true },
    }),
  ]);
  const revealedIds = new Set(matched.map((m) => m.candidateId));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Find candidates"
        description="Every candidate who can be matched. Filter it, or pick a role to see it ranked and start swiping."
      />

      <BrowseFilters initial={sp} roles={roles} selectedRole={null} />

      <p className="text-sm text-muted">
        {candidates.length} candidate{candidates.length === 1 ? "" : "s"}
        {candidates.length === 60 ? ", showing the first 60" : ""}
      </p>

      {candidates.length === 0 ? (
        <EmptyState
          icon="⌕"
          title="Nothing matched those filters"
          description="Try removing a skill or widening the location."
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {candidates.map((c) => (
            <CandidateCard
              key={c.id}
              candidate={toPublicCandidate(c, revealedIds.has(c.id))}
              score={{ score: c.strengthScore, eligible: true, blockers: [], breakdown: [] }}
              showScore={false}
              badges={
                <>
                  <Badge tone={c.availability === "ACTIVELY_LOOKING" ? "ok" : "neutral"}>
                    {c.availability.toLowerCase().replace("_", " ")}
                  </Badge>
                  {c.workTypes.slice(0, 3).map((w) => (
                    <Badge key={w} tone="craft">
                      {w.toLowerCase().replace("_", " ")}
                    </Badge>
                  ))}
                  {revealedIds.has(c.id) ? <Badge tone="accent">matched with you</Badge> : null}
                </>
              }
              actions={
                <SaveActions
                  candidateId={c.id}
                  saved={savedIds.has(c.id)}
                  roles={openRoles.map((r) => ({ id: r.id, title: r.title }))}
                  canAct={can(ctx.role, "candidate.swipe")}
                />
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
