import Link from "next/link";
import { Meter } from "@/components/ui";

/**
 * Shown to the person who was referred, while the reward is still pending.
 *
 * They are the only one who can unlock it, and before this they were the one
 * person never told it existed. It names who referred them, what is left, and
 * links straight at the thing that moves the number.
 */
export function ReferralBanner({
  referrerName,
  score,
  needed,
  remaining,
}: {
  referrerName: string;
  score: number;
  needed: number;
  remaining: number;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--accent)]/30 bg-accent-soft">
      <div className="flex flex-wrap items-start gap-4 p-5">
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-lg text-white">
          ♥
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-accent">
            {referrerName} referred you, and there is a free month in it for both of you
          </p>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Get your profile to {needed}% and you each get a month of Boost, automatically. You are
            at {score}%, so {remaining} point{remaining === 1 ? "" : "s"} to go.
          </p>
          <div className="mt-3 max-w-sm">
            <Meter value={Math.round((score / needed) * 100)} tone="brand" />
          </div>
        </div>
        <Link
          href="/candidate/profile"
          className="shrink-0 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5"
        >
          Finish my profile
        </Link>
      </div>
    </div>
  );
}
