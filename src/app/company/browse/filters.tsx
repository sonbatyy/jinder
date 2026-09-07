"use client";

import { useRouter } from "next/navigation";
import { clsx } from "clsx";
import { Heart } from "@/components/heart";

/**
 * Two controls, and that is the whole bar.
 *
 * There were nine, which is eight more than anybody used. The two that survive
 * are the two that change a screening decision rather than describe it:
 *
 *   Order    fit against the job, or who arrived most recently. Everything
 *            else about a person is already on their card.
 *   Looking  actively looking against open to offers. It is the single best
 *            predictor of whether a message gets answered, and answering is
 *            the only thing a queue is for.
 *
 * Skills, seniority and location are not filters here on purpose: the job you
 * picked already encodes them, and filtering by them again just hides people
 * the score has already ranked correctly.
 */
export function BrowseFilters({
  initial,
  roles,
  selectedRole,
  sort = "fit",
  keenOnly = false,
  likedOnly = false,
  likedCount = 0,
  showEverything,
  hiddenCount = 0,
}: {
  initial: Record<string, string | undefined>;
  roles: { id: string; title: string }[];
  selectedRole: string | null;
  sort?: string;
  keenOnly?: boolean;
  likedOnly?: boolean;
  /** How many of these people have already swiped on this job. */
  likedCount?: number;
  showEverything?: boolean;
  hiddenCount?: number;
}) {
  const router = useRouter();

  const go = (patch: Record<string, string | null>) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(initial)) if (v) params.set(k, v);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) params.delete(k);
      else params.set(k, v);
    }
    router.push(`/company/browse?${params.toString()}`);
  };

  return (
    <div className="space-y-3">
      {/*
        One chip per job, and All my jobs only when there is more than one to
        combine. With a single job the two chips said the same thing.
      */}
      <div className="flex flex-wrap items-center gap-2">
        {roles.length > 1 ? (
          <Chip on={!selectedRole} onClick={() => go({ role: null })}>
            All my jobs
          </Chip>
        ) : null}
        {roles.map((r) => (
          <Chip
            key={r.id}
            on={roles.length === 1 || selectedRole === r.id}
            onClick={() => go({ role: r.id })}
          >
            {r.title}
          </Chip>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border border-border bg-surface px-4 py-3">
        <Control label="Order">
          <Segment on={sort !== "newest"} onClick={() => go({ sort: null })}>
            Best fit
          </Segment>
          <Segment on={sort === "newest"} onClick={() => go({ sort: "newest" })}>
            Newest
          </Segment>
        </Control>

        <Control label="Looking">
          <Segment on={!keenOnly && !likedOnly} onClick={() => go({ keen: null, liked: null })}>
            Anyone open
          </Segment>
          <Segment on={keenOnly} onClick={() => go({ keen: "1", liked: null })}>
            Actively looking
          </Segment>
          {/*
            The warmest people in the queue, and they were only a small badge
            on a row before. Somebody who has already said yes turns into a
            match the moment you say it back.
          */}
          <Segment on={likedOnly} onClick={() => go({ liked: "1", keen: null })}>
            <Heart size={11} className="mr-1" />
            Liked you{likedCount > 0 ? ` (${likedCount})` : ""}
          </Segment>
        </Control>

        <label className="ml-auto flex items-center gap-2 text-sm text-muted">
            <input
              type="checkbox"
              checked={!!showEverything}
              onChange={(e) => go({ everything: e.currentTarget.checked ? "1" : null })}
              className="size-4 accent-[var(--brand)]"
            />
          Include people below the bar
          {hiddenCount > 0 && !showEverything ? (
            <span className="text-faint">({hiddenCount})</span>
          ) : null}
        </label>
      </div>
    </div>
  );
}

function Control({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs font-semibold uppercase tracking-wide text-faint">{label}</span>
      <div className="flex gap-1 rounded-full bg-surface-2 p-1">{children}</div>
    </div>
  );
}

function Segment({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={clsx(
        "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
        on ? "bg-surface text-accent shadow-sm" : "text-muted hover:text-text",
      )}
    >
      {children}
    </button>
  );
}

function Chip({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={clsx(
        "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
        on
          ? "border-transparent bg-accent-soft font-semibold text-accent"
          : "border-border-strong text-muted hover:text-text",
      )}
    >
      {children}
    </button>
  );
}
