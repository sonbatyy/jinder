import type { Metadata } from "next";
import { requireMembership, can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { candidateInclude, getAllRolesQueue, getRoleQueue, toPublicCandidate } from "@/lib/queries";
import { MIN_STRENGTH_TO_MATCH } from "@/lib/profile-strength";
import { RANKING_DISCLOSURE } from "@/lib/matching/ranking";
import { CandidateCard } from "@/components/candidate-card";
import { Badge, ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { BrowseFilters, type BrowseMode } from "./filters";
import { SaveActions } from "./save-actions";
import { QueueList, type QueueItem } from "../roles/[roleId]/queue/queue-list";
import type { Prisma } from "@prisma/client";

export const metadata: Metadata = { title: "Find candidates" };

/**
 * Two ways to look for somebody, and nothing else on the page.
 *
 * Anyone is a plain search across every candidate. My roles scores people
 * against the jobs you are running, either all of them at once (each person
 * shown under whichever role suits them best) or one role at a time, with the
 * swipe actions that can actually produce a match.
 */
export default async function BrowsePage({
  searchParams,
}: {
  searchParams: Promise<{
    mode?: string;
    role?: string;
    q?: string;
    skills?: string;
    location?: string;
    seniority?: string;
    remote?: string;
    availability?: string;
    workType?: string;
    everything?: string;
  }>;
}) {
  const sp = await searchParams;
  const ctx = await requireMembership();

  const roles = await db.role.findMany({
    where: { companyId: ctx.company.id, kind: "ROLE", status: "OPEN" },
    select: { id: true, title: true },
    orderBy: { createdAt: "desc" },
  });

  const selected = sp.role && roles.some((r) => r.id === sp.role) ? sp.role : null;
  // A role in the address bar means the roles mode, whatever the mode says.
  const mode: BrowseMode = sp.mode === "roles" || selected ? "roles" : "anyone";
  const showEverything = sp.everything === "1";
  const canSwipe = can(ctx.role, "candidate.swipe");

  // ------------------------------------------------------------- my roles
  if (mode === "roles") {
    if (roles.length === 0) {
      const drafts = await db.role.count({
        where: { companyId: ctx.company.id, kind: "ROLE", status: "DRAFT" },
      });
      return (
        <div className="space-y-5">
          <Header />
          <BrowseFilters initial={sp} mode={mode} roles={roles} selectedRole={null} />
          <EmptyState
            icon="＋"
            title={drafts > 0 ? "Your positions are still drafts" : "No open roles yet"}
            description={
              drafts > 0
                ? `You named ${drafts} position${drafts === 1 ? "" : "s"} when you signed up. Add the requirements to one and open it, and this becomes a ranked queue of people who fit it.`
                : "A role holds the requirements for one position, and it is what lets a yes from you become a match. Write one and this becomes a ranked queue."
            }
            action={
              drafts > 0 ? (
                <ButtonLink href="/company/roles">Finish a draft</ButtonLink>
              ) : (
                <ButtonLink href="/company/roles/new">Create a role</ButtonLink>
              )
            }
          />
        </div>
      );
    }

    let items: QueueItem[] = [];
    let hiddenCount = 0;
    let summary = "";

    if (selected) {
      const queue = await getRoleQueue(selected, { fullPool: showEverything });
      hiddenCount = queue.hiddenCount;
      summary = `Ranked for ${queue.role.title}.`;
      items = queue.entries.map((entry) => ({
        candidate: toPublicCandidate(entry.candidate, entry.matched),
        score: entry.score,
        likedYou: !!entry.likedAt,
        boosted: entry.boosted,
        matched: entry.matched,
        shortlisted: entry.card?.shortlisted ?? false,
        stage: entry.card?.stage ?? null,
      }));
    } else {
      const queue = await getAllRolesQueue(ctx.company.id, { fullPool: showEverything });
      hiddenCount = queue.hiddenCount;
      summary = `Scored against all ${roles.length} of your open roles, each person shown under the one they fit best.`;
      items = queue.entries.map((entry) => ({
        candidate: toPublicCandidate(entry.candidate, entry.matched),
        score: entry.score,
        likedYou: !!entry.likedAt,
        boosted: entry.boosted,
        matched: entry.matched,
        shortlisted: entry.card?.shortlisted ?? false,
        stage: entry.card?.stage ?? null,
        roleId: entry.role.id,
        roleTitle: entry.role.title,
      }));
    }

    return (
      <div className="space-y-5">
        <Header />
        <BrowseFilters
          initial={sp}
          mode={mode}
          roles={roles}
          selectedRole={selected}
          showEverything={showEverything}
          hiddenCount={hiddenCount}
        />

        <div>
          <p className="text-sm text-muted">
            {items.length} {items.length === 1 ? "person" : "people"}. {summary}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-faint">{RANKING_DISCLOSURE}</p>
        </div>

        {items.length === 0 ? (
          <EmptyState
            icon="◷"
            title="Nobody here yet"
            description={
              hiddenCount > 0
                ? `${hiddenCount} people sit below the bar your roles set. Tick show everyone and judge them yourself.`
                : "No candidate clears these roles yet. Loosen a must have, or check back as new profiles arrive."
            }
          />
        ) : (
          <QueueList roleId={selected ?? roles[0].id} items={items} canSwipe={canSwipe} />
        )}
      </div>
    );
  }

  // --------------------------------------------------------------- anyone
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
      <Header />
      <BrowseFilters initial={sp} mode={mode} roles={roles} selectedRole={null} />

      <p className="text-sm text-muted">
        {candidates.length} {candidates.length === 1 ? "person" : "people"}
        {candidates.length === 60 ? ", showing the first 60" : ""}. No scores here, because a score
        only means something against a role.
      </p>

      {candidates.length === 0 ? (
        <EmptyState
          icon="⌕"
          title="Nothing matched that search"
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
                  roles={roles}
                  canAct={canSwipe}
                />
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

function Header() {
  return (
    <PageHeader
      title="Find candidates"
      description="Search everybody, or see who fits the jobs you are hiring for."
    />
  );
}
