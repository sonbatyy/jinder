"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { clsx } from "clsx";
import { SORT_MODES, type SortMode } from "@/lib/matching/ranking";
import { Card } from "@/components/ui";

/**
 * The recruiter's override surface (spec §4): reorder freely, and reveal the
 * candidates the default queue filtered out.
 */
export function QueueControls({
  roleId,
  sort,
  fullPool,
  includeSwiped,
  hiddenCount,
}: {
  roleId: string;
  sort: SortMode;
  fullPool: boolean;
  includeSwiped: boolean;
  hiddenCount: number;
}) {
  const router = useRouter();
  const params = useSearchParams();

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (value === null) next.delete(key);
    else next.set(key, value);
    router.push(`/company/roles/${roleId}/queue?${next.toString()}`);
  };

  return (
    <Card className="flex flex-wrap items-center gap-4 p-4">
      <div className="flex flex-wrap items-center gap-1">
        <span className="mr-1 text-sm text-muted">Sort</span>
        {SORT_MODES.map((mode) => (
          <button
            key={mode.value}
            type="button"
            title={mode.hint}
            onClick={() => setParam("sort", mode.value)}
            className={clsx(
              "rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors",
              sort === mode.value ? "bg-surface-2 text-text" : "text-muted hover:text-text",
            )}
          >
            {mode.label}
          </button>
        ))}
      </div>

      <label className="ml-auto flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={fullPool}
          onChange={(e) => setParam("pool", e.currentTarget.checked ? "all" : null)}
          className="size-4 accent-[var(--brand)]"
        />
        <span>
          Show full pool
          {hiddenCount > 0 && !fullPool ? (
            <span className="ml-1 text-faint">({hiddenCount} below the bar)</span>
          ) : null}
        </span>
      </label>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={includeSwiped}
          onChange={(e) => setParam("reviewed", e.currentTarget.checked ? "1" : null)}
          className="size-4 accent-[var(--brand)]"
        />
        <span>Include already reviewed</span>
      </label>
    </Card>
  );
}
