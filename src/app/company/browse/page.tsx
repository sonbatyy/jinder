import type { Metadata } from "next";
import Link from "next/link";
import { requireMembership, can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { getAllRolesQueue, getRoleQueue, toPublicCandidate } from "@/lib/queries";
import { RANKING_DISCLOSURE } from "@/lib/matching/ranking";
import { planById } from "@/lib/plans";
import { ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { BrowseFilters } from "./filters";
import { BrowseSplit } from "./browse-split";
import type { QueueItem } from "@/lib/queue-item";
import { SpotMark } from "@/components/illustrations";

export const metadata: Metadata = { title: "Find candidates" };

/**
 * One list, one person open beside it, two controls.
 *
 * A job is a queue and a queue is what a plan buys, so the jobs you are running
 * are the tabs across the top. Searching outside them is a bigger plan, because
 * that is a different product: the queue does the work for you, the open search
 * makes you do it yourself.
 */
export default async function BrowsePage({
  searchParams,
}: {
  searchParams: Promise<{
    role?: string;
    sort?: string;
    keen?: string;
    liked?: string;
    everything?: string;
  }>;
}) {
  const sp = await searchParams;
  const ctx = await requireMembership();

  const allRoles = await db.role.findMany({
    where: { companyId: ctx.company.id, kind: "ROLE" },
    select: { id: true, title: true, status: true },
    orderBy: { createdAt: "desc" },
  });
  const roles = allRoles.filter((r) => r.status === "OPEN");

  const asked = sp.role ? allRoles.find((r) => r.id === sp.role) : undefined;
  // With one job there is nothing to combine, so it is always the one selected.
  const selected = asked?.status === "OPEN" ? asked.id : roles.length === 1 ? roles[0].id : null;

  const sort = sp.sort === "newest" ? "newest" : "recommended";
  const keenOnly = sp.keen === "1";
  const likedOnly = sp.liked === "1";
  const showEverything = sp.everything === "1";
  const canSwipe = can(ctx.role, "candidate.swipe");

  const bar = (hiddenCount = 0, likedCount = 0) => (
    <BrowseFilters
      initial={sp}
      roles={roles}
      selectedRole={selected}
      sort={sp.sort}
      keenOnly={keenOnly}
      likedOnly={likedOnly}
      likedCount={likedCount}
      showEverything={showEverything}
      hiddenCount={hiddenCount}
    />
  );

  // A queue link from a job that is not open explains itself rather than
  // silently dropping you into a different view.
  if (asked && asked.status !== "OPEN") {
    return (
      <div className="space-y-5">
        <Header plan={planById(ctx.company.plan).name} />
        {bar()}
        <EmptyState
          icon={<SpotMark kind="clock" />}
          title={`${asked.title} is ${asked.status.toLowerCase()}, so it has no queue`}
          description="A job only receives candidates while it is open. Open it and this becomes a ranked list of the people who fit it."
          action={<ButtonLink href={`/company/roles/${asked.id}`}>Open this job</ButtonLink>}
        />
      </div>
    );
  }

  // Every view is scored against a job, so no open job means nothing to show.
  if (roles.length === 0) {
    const drafts = allRoles.filter((r) => r.status === "DRAFT").length;
    return (
      <div className="space-y-5">
        <Header plan={planById(ctx.company.plan).name} />
        {bar()}
        <EmptyState
          icon={<SpotMark kind="plus" />}
          title={drafts > 0 ? "Your jobs are still drafts" : "No open jobs yet"}
          description={
            drafts > 0
              ? `You named ${drafts} job${drafts === 1 ? "" : "s"} when you signed up. Add the requirements to one and open it, and this becomes a ranked list of people who fit it.`
              : "A job holds the requirements for one position, and it is what turns a yes from you into a match. Write one and this becomes a ranked list."
          }
          action={
            <ButtonLink href={drafts > 0 ? "/company/roles" : "/company/roles/new"}>
              {drafts > 0 ? "Finish a draft" : "Create a job"}
            </ButtonLink>
          }
        />
      </div>
    );
  }

  let items: QueueItem[] = [];
  let hiddenCount = 0;
  let summary = "";

  if (selected) {
    const queue = await getRoleQueue(selected, { sort, fullPool: showEverything });
    hiddenCount = queue.hiddenCount;
    summary = `Ranked for ${queue.role.title}.`;
    items = toItems(queue.entries);
  } else {
    const queue = await getAllRolesQueue(ctx.company.id, { sort, fullPool: showEverything });
    hiddenCount = queue.hiddenCount;
    summary = `Across all ${roles.length} of your open jobs, each person under the one they fit best.`;
    items = toItems(queue.entries);
  }

  // Counted before either filter narrows the list, so the number on the chip
  // is how many are waiting on you rather than how many survived a filter.
  const likedCount = items.filter((i) => i.likedYou).length;
  if (likedOnly) items = items.filter((i) => i.likedYou);
  else if (keenOnly) items = items.filter((i) => i.candidate.availability === "ACTIVELY_LOOKING");

  return (
    <div className="space-y-5">
      <Header plan={planById(ctx.company.plan).name} />
      {bar(hiddenCount, likedCount)}

      <div>
        <p className="text-sm text-muted">
          {items.length} {items.length === 1 ? "person" : "people"}. {summary}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-faint">{RANKING_DISCLOSURE}</p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<SpotMark kind="clock" />}
          title="Nobody here yet"
          description={
            likedOnly
              ? "Nobody has swiped on this job yet. They will appear here the moment somebody does."
              : keenOnly
                ? "Nobody actively looking right now. Switch back to anyone open to see the rest."
              : hiddenCount > 0
                ? `${hiddenCount} people sit below the bar your jobs set. Tick the box to judge them yourself.`
                : "No candidate clears these jobs yet. Loosen a must have, or check back as new profiles arrive."
          }
        />
      ) : (
        <BrowseSplit roleId={selected ?? roles[0]?.id ?? ""} items={items} canSwipe={canSwipe} />
      )}

      <p className="text-xs leading-relaxed text-faint">
        You see the people who fit the jobs you are running, because a job is a queue. Running more
        jobs at once is what a bigger plan buys.{" "}
        <Link href="/company/billing" className="font-medium underline">
          See the plans
        </Link>
        .
      </p>
    </div>
  );
}

type Entry = Awaited<ReturnType<typeof getRoleQueue>>["entries"][number] & {
  role?: { id: string; title: string };
};

function toItems(entries: Entry[]): QueueItem[] {
  return entries.map((entry) => ({
    candidate: toPublicCandidate(entry.candidate, entry.matched),
    score: entry.score,
    likedYou: !!entry.likedAt,
    boosted: entry.boosted,
    matched: entry.matched,
    shortlisted: entry.card?.shortlisted ?? false,
    stage: entry.card?.stage ?? null,
    roleId: entry.role?.id,
    roleTitle: entry.role?.title,
  }));
}

function Header({ plan }: { plan: string }) {
  return (
    <PageHeader
      title="Find candidates"
      description="Pick a job, see who fits it, read one person properly."
      action={
        <span className="rounded-full bg-surface-2 px-3 py-1.5 text-xs font-semibold text-muted">
          {plan} plan
        </span>
      }
    />
  );
}
