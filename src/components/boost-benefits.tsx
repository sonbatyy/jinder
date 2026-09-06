import { BOOST_BENEFITS } from "@/lib/boost-benefits";

/**
 * The difference between the two, side by side.
 *
 * Boost used to be one paragraph of prose, which is no way to tell whether you
 * are on the paid version: you could read it and still not know what changed.
 * A row per benefit, with what you get either way, is checkable.
 */
export function BoostBenefits({ boosted }: { boosted: boolean }) {
  return (
    <ul className="divide-y divide-[var(--border)]">
      {BOOST_BENEFITS.map((b) => (
        <li key={b.title} className="grid gap-1 px-5 py-4 sm:grid-cols-[11rem_1fr_1fr] sm:gap-4">
          <p className="text-sm font-semibold">{b.title}</p>

          <p className={boosted ? "text-sm text-faint line-through" : "text-sm text-muted"}>
            <span className="mr-1.5 text-xs uppercase tracking-wide text-faint">Free</span>
            {b.free}
          </p>

          <p className={boosted ? "text-sm font-medium text-accent" : "text-sm text-muted"}>
            <span className="mr-1.5 text-xs uppercase tracking-wide text-accent">
              {boosted ? "Yours" : "Boost"}
            </span>
            {b.boosted}
          </p>
        </li>
      ))}
    </ul>
  );
}
