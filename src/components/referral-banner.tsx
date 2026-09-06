import { Meter } from "@/components/ui";
import { Heart } from "@/components/heart";

/**
 * Shown to the person who was referred, while the reward is still pending.
 *
 * They are the only one who can unlock it, and before this they were the one
 * person never told it existed. It names who referred them and what is left.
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
      {/*
        No button. This sits at the top of the profile page, which is the thing
        it would have sent you to, so it says what is left and gets out of the
        way rather than pointing at the page you are already on.
      */}
      <div className="flex flex-wrap items-start gap-4 p-5">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-white">
          <Heart size={18} />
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
      </div>
    </div>
  );
}
