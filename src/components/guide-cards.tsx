"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { clsx } from "clsx";
import { Icon } from "@/components/icons";
import type { Guide } from "@/app/help/guides";

const TONE: Record<Guide["tone"], { text: string; chip: string; ring: string }> = {
  match: {
    text: "text-[var(--tone-match)]",
    chip: "bg-[var(--tone-match-soft)]",
    ring: "ring-[var(--tone-match)] border-[var(--tone-match)]",
  },
  trust: {
    text: "text-[var(--tone-trust)]",
    chip: "bg-[var(--tone-trust-soft)]",
    ring: "ring-[var(--tone-trust)] border-[var(--tone-trust)]",
  },
  money: {
    text: "text-[var(--tone-money)]",
    chip: "bg-[var(--tone-money-soft)]",
    ring: "ring-[var(--tone-money)] border-[var(--tone-money)]",
  },
  craft: {
    text: "text-[var(--tone-craft)]",
    chip: "bg-[var(--tone-craft-soft)]",
    ring: "ring-[var(--tone-craft)] border-[var(--tone-craft)]",
  },
};

/**
 * How to guides as cards that open in place.
 *
 * Tapping one expands a numbered walkthrough underneath it, so the grid stays
 * a menu and the steps only appear for the one you asked for.
 */
export function GuideCards({ guides }: { guides: Guide[] }) {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="grid gap-4 md:grid-cols-2" data-reveal-stagger data-reveal-step="60">
      {guides.map((guide) => {
        const isOpen = openId === guide.id;
        const tone = TONE[guide.tone];
        return (
          <div key={guide.id} className={isOpen ? "md:col-span-2" : undefined}>
            <div
              className={clsx(
                "overflow-hidden rounded-2xl border bg-surface transition-colors",
                isOpen ? "h-auto" : "h-full",
                isOpen ? clsx(tone.ring, "ring-1") : "border-border hover:border-border-strong",
              )}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenId(isOpen ? null : guide.id)}
                className="flex w-full items-start gap-4 p-5 text-left"
              >
                <span
                  className={clsx(
                    "grid size-11 shrink-0 place-items-center rounded-full",
                    tone.chip,
                    tone.text,
                  )}
                >
                  <Icon name={guide.icon} size={21} />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{guide.title}</span>
                    <span className="text-xs text-faint">
                      {guide.steps.length} steps · {guide.minutes} min
                    </span>
                  </span>
                  <span className="mt-1 block text-sm leading-relaxed text-muted">
                    {guide.blurb}
                  </span>
                </span>

                <span
                  aria-hidden
                  className={clsx(
                    "mt-0.5 grid size-8 shrink-0 place-items-center rounded-full border border-border text-muted transition-transform duration-200",
                    isOpen && "rotate-90",
                  )}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen ? (
                  <motion.div
                    key={`${guide.id}-steps`}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <ol className="m-0 list-none border-t border-border bg-surface-2 p-5 sm:p-6">
                      {guide.steps.map((step, i) => (
                        <li key={step.title} className="flex gap-4 py-3 first:pt-0 last:pb-0">
                          <span
                            className={clsx(
                              "grid size-7 shrink-0 place-items-center rounded-full bg-surface font-mono text-xs font-bold",
                              tone.text,
                            )}
                          >
                            {i + 1}
                          </span>
                          <div className="min-w-0">
                            <h4 className="text-sm font-semibold">{step.title}</h4>
                            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
                              {step.body}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </div>
        );
      })}
    </div>
  );
}
