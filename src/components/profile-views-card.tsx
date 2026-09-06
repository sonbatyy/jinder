import Link from "next/link";
import { Card, CardHeader } from "@/components/ui";
import { VIEW_WINDOW_DAYS } from "@/lib/boost-benefits";
import type { ProfileViewSummary } from "@/lib/profile-views";
import { Heart } from "@/components/heart";

/**
 * Who read your profile, in the last month.
 *
 * Free gets the count, which is real information: it tells you whether the
 * problem is that nobody is looking or that people look and move on. Boost
 * gets the names, which is the part you would pay for. The locked state shows
 * the shape of what it is hiding rather than an empty promise.
 */
export function ProfileViewsCard({
  views,
  boosted,
}: {
  views: ProfileViewSummary;
  boosted: boolean;
}) {
  return (
    <Card>
      <CardHeader
        title="Who looked at you"
        description={`Companies that opened your full profile in the last ${VIEW_WINDOW_DAYS} days.`}
      />

      <div className="p-5">
        {views.total === 0 ? (
          <p className="text-sm text-muted">
            Nobody yet. A company only appears here once it opens your card properly, so this stays
            empty until you are landing in queues.
          </p>
        ) : (
          <>
            <div className="flex gap-8">
              <div>
                <p className="text-3xl font-semibold tabular-nums">{views.total}</p>
                <p className="text-sm text-muted">
                  {views.total === 1 ? "read" : "reads"}
                </p>
              </div>
              <div>
                <p className="text-3xl font-semibold tabular-nums">{views.companies}</p>
                <p className="text-sm text-muted">
                  {views.companies === 1 ? "company" : "companies"}
                </p>
              </div>
            </div>

            {boosted ? (
              <ul className="mt-5 divide-y divide-[var(--border)] border-t border-border">
                {views.detail.map((v, i) => (
                  <li key={i} className="flex items-center gap-3 py-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface-2 text-sm font-semibold text-muted">
                      {v.company.slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{v.company}</p>
                      <p className="truncate text-xs text-muted">{v.role}</p>
                    </div>
                    <span className="shrink-0 text-xs text-faint">
                      {v.at.toLocaleDateString()}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-5 rounded-xl border border-[var(--accent)]/25 bg-accent-soft p-4 text-left">
                <p className="text-sm font-semibold text-accent">
                  <Heart size={15} className="mr-1.5" />
                  Boost shows you which {views.companies === 1 ? "company" : "companies"}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  You can see that it is happening. Boost tells you who, which role they were
                  filling, and when, so you know whether to follow up or fix your card.
                </p>
                <Link
                  href="/candidate/settings"
                  className="mt-3 inline-block rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white"
                >
                  See what Boost gets you
                </Link>
              </div>
            )}
          </>
        )}
      </div>
    </Card>
  );
}
