"use client";

import { useState, useTransition } from "react";
import { motion } from "motion/react";
import { toggleBoost } from "../actions";
import { Button } from "@/components/ui";
import { BOOST_BENEFITS } from "@/lib/boost-benefits";
import { Heart } from "@/components/heart";

/**
 * The one card on the page trying to sell you something, and it looks like it.
 *
 * Turning Boost off asks first. It is the only control here that throws away
 * something you are already holding: the days left do not come back, and a
 * referral month is worth more than a mis-tap.
 */
export function BoostCard({
  active,
  until,
  daysLeft,
  price,
}: {
  active: boolean;
  until: Date | null;
  daysLeft: number;
  price: number;
}) {
  const [asking, setAsking] = useState(false);
  const [pending, startTransition] = useTransition();

  const act = () =>
    startTransition(async () => {
      await toggleBoost();
      setAsking(false);
    });

  return (
    <div className="overflow-hidden rounded-2xl border border-transparent bg-accent text-white shadow-[var(--shadow-pop)]">
      <div className="p-6">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-white/70">
              {active ? `Boost is on · ${daysLeft} day${daysLeft === 1 ? "" : "s"} left` : "jinder Boost"}
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">
              Be seen by more of the right people
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-white/85">
              {active
                ? "Three things work differently while this is on."
                : "Three things work differently, for €" + price + " a month."}
            </p>

            {/* The difference, itemised, rather than a paragraph you cannot check. */}
            <ul className="mt-4 space-y-2.5">
              {BOOST_BENEFITS.map((b) => (
                <li key={b.title} className="flex gap-2.5 text-sm leading-relaxed">
                  <span aria-hidden className="mt-px shrink-0 text-white/70">
                    {active ? "✓" : "○"}
                  </span>
                  <span>
                    <span className="font-semibold">{b.title}: </span>
                    <span className="text-white/85">{b.boosted}</span>
                  </span>
                </li>
              ))}
            </ul>

            <p className="mt-3 text-xs leading-relaxed text-white/60">
              It changes where you sit and what you can see, never whether you match. Companies
              still see your score and can reorder at any time.
            </p>
            {active && until ? (
              <p className="mt-2 text-sm text-white/70">Runs until {until.toLocaleDateString()}.</p>
            ) : null}
          </div>
          <Heart size={30} className="mt-1 shrink-0" />
        </div>

        {asking ? (
          <motion.div
            initial={{ y: 8 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="mt-5 rounded-xl bg-white p-5 text-left text-text"
          >
            <p className="font-semibold">Turn Boost off?</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              You have {daysLeft} day{daysLeft === 1 ? "" : "s"} left
              {until ? `, until ${until.toLocaleDateString()}` : ""}. Turning it off ends it now and
              those days do not come back. You drop to one job title at a time, and your likes go
              back to sitting in the queue in the usual order.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button tone="neutral" onClick={() => setAsking(false)} disabled={pending}>
                Keep my Boost
              </Button>
              <Button tone="danger" onClick={act} disabled={pending}>
                {pending ? "Turning off…" : "Turn it off anyway"}
              </Button>
            </div>
          </motion.div>
        ) : (
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={pending}
              onClick={() => (active ? setAsking(true) : act())}
              className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-accent transition-transform hover:-translate-y-0.5 disabled:opacity-60"
            >
              {pending
                ? "Turning on…"
                : active
                  ? "Turn boost off"
                  : `Turn boost on, €${price} a month`}
            </button>
            {!active ? <span className="text-sm text-white/75">Cancel whenever.</span> : null}
          </div>
        )}
      </div>
    </div>
  );
}
