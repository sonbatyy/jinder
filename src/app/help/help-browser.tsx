"use client";

import { useMemo, useState } from "react";
import { clsx } from "clsx";
import { Icon } from "@/components/icons";
import { Card } from "@/components/ui";
import type { FaqCategory, FaqTone } from "./faq-data";

const TONE: Record<FaqTone, { text: string; chip: string }> = {
  match: { text: "text-[var(--tone-match)]", chip: "bg-[var(--tone-match-soft)]" },
  trust: { text: "text-[var(--tone-trust)]", chip: "bg-[var(--tone-trust-soft)]" },
  money: { text: "text-[var(--tone-money)]", chip: "bg-[var(--tone-money-soft)]" },
  craft: { text: "text-[var(--tone-craft)]", chip: "bg-[var(--tone-craft-soft)]" },
};

/**
 * Help centre browser.
 *
 * Topic cards across the top act as filters, each in its own hue so the page
 * has colour and a way in. Below, every answer is an accordion card with an
 * arrow that swings down as it opens.
 */
export function HelpBrowser({ categories }: { categories: FaqCategory[] }) {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return categories
      .filter((c) => !topic || c.id === topic)
      .map((c) => ({
        ...c,
        entries: c.entries.filter((e) =>
          q ? `${e.q} ${e.a}`.toLowerCase().includes(q) : true,
        ),
      }))
      .filter((c) => c.entries.length > 0);
  }, [categories, query, topic]);

  const count = filtered.reduce((n, c) => n + c.entries.length, 0);

  return (
    <div>
      {/* topic cards, doubling as filters */}
      <ul
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        data-reveal-stagger
        data-reveal-step="60"
      >
        {categories.map((c) => {
          const active = topic === c.id;
          return (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => setTopic(active ? null : c.id)}
                aria-pressed={active}
                className="h-full w-full text-left"
              >
                <Card
                  className={clsx(
                    "lift h-full p-5",
                    active && "border-[var(--brand-deep)] ring-1 ring-[var(--brand-deep)]",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className={clsx(
                        "grid size-10 shrink-0 place-items-center rounded-full",
                        TONE[c.tone].chip,
                        TONE[c.tone].text,
                      )}
                    >
                      <Icon name={c.icon} />
                    </span>
                    <span className="text-xs tabular-nums text-faint">{c.entries.length}</span>
                  </div>
                  <h3 className="mt-4 font-semibold">{c.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{c.blurb}</p>
                </Card>
              </button>
            </li>
          );
        })}
      </ul>

      {/* one search box, and the topic cards above are the only other filter */}
      <div className="relative mt-8" data-reveal>
        <span className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-faint">
          <Icon name="search" size={17} />
        </span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search the answers"
          placeholder="Search every answer"
          className="w-full rounded-full border border-border-strong bg-surface py-4 pl-12 pr-5 placeholder:text-faint focus:border-[var(--brand-deep)] focus:outline-none focus:shadow-[0_0_0_3px_var(--brand-soft)]"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3 pb-5 pt-6">
        <p aria-live="polite" className="text-sm text-muted">
          {count} answer{count === 1 ? "" : "s"}
          {query.trim() ? ` matching “${query.trim()}”` : ""}
        </p>
        {topic || query ? (
          <button
            type="button"
            onClick={() => {
              setTopic(null);
              setQuery("");
            }}
            className="rounded-full px-3 py-1 text-sm font-medium text-[var(--brand-deep)] hover:underline"
          >
            Show everything
          </button>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <Card className="p-14 text-center">
          <p className="font-medium">Nothing matched that</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
            Try a different word, or contact us and we will answer it directly and add it here.
          </p>
        </Card>
      ) : (
        <div className="flex flex-col gap-4" data-reveal-stagger data-reveal-step="50">
          {filtered.flatMap((category) =>
            category.entries.map((entry) => (
              <details
                key={`${category.id}-${entry.q}`}
                className="group rounded-2xl border border-border bg-surface px-5 transition-colors duration-200 hover:border-border-strong open:border-border-strong open:bg-surface-2"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-5 transition-colors group-hover:text-[var(--brand-deep)]">
                  <span className={clsx("shrink-0", TONE[category.tone].text)}>
                    <Icon name={category.icon} size={18} />
                  </span>
                  <span className="min-w-0 flex-1 font-medium">{entry.q}</span>
                  <span
                    aria-hidden
                    className="grid size-8 shrink-0 place-items-center rounded-full border border-border bg-surface text-muted transition-transform duration-200 group-open:rotate-90"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 5l7 7-7 7" />
                    </svg>
                  </span>
                </summary>
                <div className="pb-6 pl-[2.4rem] pt-1">
                  <p className="max-w-2xl text-sm leading-relaxed text-muted">{entry.a}</p>
                  <p className="mt-3 text-xs text-faint">
                    {category.title}
                    {entry.audience !== "both"
                      ? ` · ${entry.audience === "candidate" ? "candidates" : "companies"}`
                      : ""}
                  </p>
                </div>
              </details>
            )),
          )}
        </div>
      )}
    </div>
  );
}
