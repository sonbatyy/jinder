import { Badge } from "@/components/ui";
import type { MatchScore } from "@/lib/matching/types";

/**
 * The explainability surface required by spec §5. Every score is broken down
 * into named dimensions with the matched fields and the gaps stated plainly.
 */
export function MatchExplanation({
  score,
  compact = false,
  variant = "full",
}: {
  score: MatchScore;
  compact?: boolean;
  /**
   * "summary" is the scannable form used in a queue: what matched, what is
   * missing, and nothing else. "full" adds the per dimension bars, which are
   * what you want once you have stopped to look at one person properly.
   */
  variant?: "summary" | "full";
}) {
  const shown = compact ? score.breakdown.filter((d) => d.matched.length || d.gaps.length) : score.breakdown;

  if (variant === "summary") {
    const matched = score.breakdown.flatMap((d) => d.matched).slice(0, 7);
    const gaps = score.breakdown.flatMap((d) => d.gaps).slice(0, 4);
    return (
      <div className="space-y-2">
        {score.blockers.length > 0 ? (
          <p className="text-xs text-[var(--warn)]">
            <span className="font-semibold">Missing must haves: </span>
            {score.blockers.join(", ")}
          </p>
        ) : null}
        {matched.length ? (
          <div className="flex flex-wrap gap-1.5">
            {matched.map((m) => (
              <Badge key={`m-${m}`} tone="ok">
                ✓ {m}
              </Badge>
            ))}
          </div>
        ) : null}
        {gaps.length ? (
          <div className="flex flex-wrap gap-1.5">
            {gaps.map((g) => (
              <Badge key={`g-${g}`} tone="warn">
                {g}
              </Badge>
            ))}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {score.blockers.length > 0 ? (
        <div className="rounded-xl bg-[var(--warn-soft)] px-3 py-2 text-xs text-[var(--warn)]">
          <span className="font-semibold">Missing must haves: </span>
          {score.blockers.join(", ")}
        </div>
      ) : null}

      {shown.map((d) => (
        <div key={d.dimension}>
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-sm font-medium">{d.label}</p>
            <p className="font-mono text-xs text-faint tabular-nums">
              {d.earned.toFixed(0)}/{d.max}
            </p>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-500"
              style={{ width: `${(d.earned / d.max) * 100}%` }}
            />
          </div>
          <p className="mt-1 text-xs text-muted">{d.detail}</p>
          {d.matched.length || d.gaps.length ? (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {d.matched.slice(0, 8).map((m) => (
                <Badge key={`m-${m}`} tone="ok">
                  ✓ {m}
                </Badge>
              ))}
              {d.gaps.slice(0, 6).map((g) => (
                <Badge key={`g-${g}`} tone="warn">
                  {g}
                </Badge>
              ))}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}
