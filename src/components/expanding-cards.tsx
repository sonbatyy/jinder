"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { clsx } from "clsx";
import { ButtonLink } from "@/components/ui";

export type ExpandingCard = {
  id: string;
  name: string;
  price: string;
  priceNote?: string;
  tagline: string;
  bestFor: string;
  detail: string;
  features: string[];
  highlight?: boolean;
  href: string;
  cta: string;
};

/**
 * Cards you can open.
 *
 * Tapping a card rings it and expands a panel underneath with the long form
 * detail and the call to action, so the grid stays scannable while the depth
 * is one tap away. Same interaction as the Fitout pricing paths.
 *
 * The whole card is a button, so it works from the keyboard, and the panel is
 * height animated rather than toggled, so nothing jumps.
 */
export function ExpandingCards({ cards }: { cards: ExpandingCard[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = cards.find((c) => c.id === openId) ?? null;

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-reveal-stagger data-reveal-step="70">
        {cards.map((card) => {
          const isOpen = openId === card.id;
          return (
            <button
              key={card.id}
              type="button"
              aria-expanded={isOpen}
              aria-controls={`card-panel-${card.id}`}
              onClick={() => setOpenId(isOpen ? null : card.id)}
              className={clsx(
                "lift flex h-full flex-col rounded-2xl border bg-surface p-6 text-left",
                isOpen
                  ? "border-brand ring-2 ring-[var(--brand)]"
                  : card.highlight
                    ? "border-brand"
                    : "border-border",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-semibold">{card.name}</h3>
                <span
                  aria-hidden
                  className={clsx(
                    "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2 transition-colors",
                    isOpen
                      ? "border-brand bg-brand text-[var(--brand-text)]"
                      : "border-border-strong text-transparent",
                  )}
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 12.5l5.2 5.2L20 7" />
                  </svg>
                </span>
              </div>

              <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">{card.price}</p>
              {card.priceNote ? (
                <p className="mt-0.5 text-sm text-muted">{card.priceNote}</p>
              ) : null}
              <p className="mt-3 text-sm font-medium text-accent">{card.tagline}</p>

              <ul className="mt-4 flex flex-1 flex-col gap-2 border-t border-border pt-4">
                {card.features.map((f) => (
                  <li key={f} className="flex gap-2.5 text-sm leading-relaxed text-muted">
                    <span aria-hidden className="mt-0.5 shrink-0 text-accent">
                      ✓
                    </span>
                    {f}
                  </li>
                ))}
              </ul>

              <span className="mt-5 text-sm font-semibold text-[var(--brand-deep)]">
                {isOpen ? "Close" : "See what you get"}
              </span>
            </button>
          );
        })}
      </div>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            key={open.id}
            id={`card-panel-${open.id}`}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-4 rounded-2xl border-2 border-brand bg-surface-2 p-6 sm:p-8">
              <div className="flex items-start justify-between gap-6">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
                    {open.bestFor}
                  </p>
                  <h3 className="mt-2 text-2xl font-semibold tracking-tight">{open.name}</h3>
                  <p className="mt-1 text-sm text-muted">
                    {open.price}
                    {open.priceNote ? ` · ${open.priceNote}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpenId(null)}
                  aria-label="Close"
                  className="grid size-9 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-surface hover:text-text"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </div>

              <p className="mt-5 max-w-2xl leading-relaxed text-muted">{open.detail}</p>

              <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-border pt-6">
                <ButtonLink href={open.href}>{open.cta}</ButtonLink>
                <button
                  type="button"
                  onClick={() => setOpenId(null)}
                  className="rounded-full px-4 py-2.5 text-sm font-semibold text-muted transition-colors hover:text-text"
                >
                  Compare something else
                </button>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
