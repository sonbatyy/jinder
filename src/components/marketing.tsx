import Link from "next/link";
import { clsx } from "clsx";
import { Badge } from "@/components/ui";

/*
  Marketing building blocks.

  Nothing here paints a background. The page is one continuous surface and
  sections are separated by space, so the eye reads it as a single document
  rather than a stack of coloured blocks.
*/

export type Tone = "match" | "trust" | "money" | "craft";

const TONE_TEXT: Record<Tone, string> = {
  match: "text-[var(--tone-match)]",
  trust: "text-[var(--tone-trust)]",
  money: "text-[var(--tone-money)]",
  craft: "text-[var(--tone-craft)]",
};

/**
 * Section eyebrow. Each section can take its own hue so a long page is not
 * one flat colour, while the primary button stays baby blue everywhere.
 */
export function Eyebrow({ tone = "match", children }: { tone?: Tone; children: React.ReactNode }) {
  return (
    <p className={`text-[13px] font-semibold uppercase tracking-[0.16em] ${TONE_TEXT[tone]}`}>
      {children}
    </p>
  );
}

/**
 * Text on one side, artwork on the other, alternating down the page. The two
 * halves reveal in sequence so the words land just before the picture.
 */
export function FeatureRow({
  eyebrow,
  tone = "match",
  title,
  body,
  bullets = [],
  reverse = false,
  visual,
}: {
  eyebrow: string;
  tone?: Tone;
  title: string;
  body: string;
  bullets?: string[];
  reverse?: boolean;
  visual: React.ReactNode;
}) {
  return (
    <section className="px-6 py-[clamp(56px,8vw,110px)] md:px-8">
      <div className="mx-auto grid max-w-[1280px] items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <div className={reverse ? "lg:order-2" : undefined} data-reveal>
          <Eyebrow tone={tone}>{eyebrow}</Eyebrow>
          <h2 className="display mt-4 text-balance text-[clamp(1.7rem,3.2vw,2.6rem)] leading-[1.02]">
            {title}
          </h2>
          <p className="mt-5 max-w-xl leading-relaxed text-muted">{body}</p>
          {bullets.length ? (
            <ul className="mt-7 flex flex-col gap-3">
              {bullets.map((b) => (
                <li key={b} className="flex items-start gap-3">
                  <span aria-hidden className={`mt-0.5 shrink-0 ${TONE_TEXT[tone]}`}>
                    ✓
                  </span>
                  <span className="text-sm leading-relaxed">{b}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className={reverse ? "lg:order-1" : undefined} data-reveal data-reveal-delay="120">
          {visual}
        </div>
      </div>
    </section>
  );
}

/**
 * The journey rail. Stops run down one side of a dashed road whose fill draws
 * downward when it scrolls into view, arriving at a pulsing heart. Vertical at
 * every width, so the eye only ever tracks one line.
 */
export function JourneyRail({
  steps,
  destination,
  tone = "match",
}: {
  steps: { title: string; body: string }[];
  destination: string;
  tone?: Tone;
}) {
  return (
    <div className="journey relative" style={{ ["--hue" as string]: `var(--tone-${tone})` }}>
      <div className="journey-rail" aria-hidden data-reveal>
        <span className="journey-rail-fill" />
      </div>
      <span className="journey-origin" aria-hidden />

      <ol className="relative z-10 m-0 list-none p-0" data-reveal-stagger data-reveal-step="90">
        {steps.map((step, i) => (
          <li key={step.title} className="journey-step">
            <span className="journey-node" aria-hidden>
              <span className="journey-node-num">{i + 1}</span>
            </span>
            <div className="journey-body">
              <h3 className="font-semibold">{step.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="journey-end relative z-10" data-reveal>
        <span className="journey-seal">
          <span className="journey-ping" aria-hidden />
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M12 21S3.5 15.6 3.5 9.8C3.5 6.6 6 4 9.1 4c1.6 0 3.1.7 4.1 1.9A5.4 5.4 0 0 1 17.3 4c3.1 0 5.6 2.6 5.6 5.8C22.9 15.6 12 21 12 21Z" />
          </svg>
        </span>
        <span className="journey-end-label">{destination}</span>
      </div>
    </div>
  );
}

export function MarketingHero({
  eyebrow,
  tone = "match",
  title,
  lede,
  compact = false,
  children,
}: {
  eyebrow: string;
  tone?: Tone;
  title: string;
  lede: string;
  /** Utility pages arrive with a job to do, so they get less air overhead. */
  compact?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <section
      className={clsx(
        "-mt-20 px-6 md:px-8",
        compact
          ? "pb-6 pt-[clamp(126px,13vw,164px)]"
          : "pb-[clamp(48px,7vw,96px)] pt-[clamp(150px,17vw,230px)]",
      )}
    >
      <div className="mx-auto max-w-[1280px]" data-reveal>
        <Eyebrow tone={tone}>{eyebrow}</Eyebrow>
        <h1 className="display mt-5 max-w-3xl text-[clamp(2.35rem,5.2vw,3.75rem)] leading-[1.0]">
          {title}
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">{lede}</p>
        {children ? <div className="mt-9 flex flex-wrap gap-3">{children}</div> : null}
      </div>
    </section>
  );
}

export function Section({
  title,
  lede,
  children,
  tight = false,
  flush = false,
}: {
  title: string;
  lede?: string;
  children: React.ReactNode;
  tight?: boolean;
  /** Drops the top padding when the section follows a compact hero. */
  flush?: boolean;
}) {
  return (
    <section
      className={clsx("px-6 md:px-8", tight ? "section-tight" : "section", flush && "pt-0")}
    >
      <div className="mx-auto max-w-[1280px]" data-reveal>
        <h2 className="display max-w-2xl text-[clamp(1.6rem,2.8vw,2.25rem)] leading-[1.04]">
          {title}
        </h2>
        {lede ? <p className="mt-3 max-w-xl leading-relaxed text-muted">{lede}</p> : null}
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}

/**
 * Capabilities as a plain divided list rather than a grid of boxes. Fewer
 * edges on screen, so a long list still reads as one thing.
 */
export function FeatureList({ items }: { items: { title: string; body: string }[] }) {
  return (
    <ul className="grid gap-x-14 gap-y-9 md:grid-cols-2" data-reveal-stagger data-reveal-step="60">
      {items.map((item) => (
        <li key={item.title}>
          <h3 className="font-semibold">{item.title}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">{item.body}</p>
        </li>
      ))}
    </ul>
  );
}

/** Numbered walkthrough. Rules instead of cards, for the same reason. */
export function Steps({ steps }: { steps: { title: string; body: string }[] }) {
  return (
    <ol className="divide-y divide-[var(--border)] border-y border-border" data-reveal-stagger>
      {steps.map((step, i) => (
        <li key={step.title} className="flex gap-5 py-6">
          <span className="mt-0.5 shrink-0 font-mono text-sm text-accent">
            {String(i + 1).padStart(2, "0")}
          </span>
          <div className="min-w-0">
            <h3 className="font-semibold">{step.title}</h3>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">{step.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** A short list of promises, used once per page rather than as a full table. */
export function PromiseList({ items }: { items: string[] }) {
  return (
    <ul className="grid gap-x-14 gap-y-3 md:grid-cols-2">
      {items.map((item) => (
        <li key={item} className="flex gap-2.5 text-sm leading-relaxed text-muted">
          <span aria-hidden className="mt-0.5 shrink-0 text-accent">
            ✓
          </span>
          {item}
        </li>
      ))}
    </ul>
  );
}

export function InlineLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="font-medium text-[var(--brand-deep)] underline underline-offset-2 hover:opacity-80"
    >
      {children}
    </Link>
  );
}

export { Badge };


/**
 * The one saturated band on a page.
 *
 * Every public page is pale surfaces end to end, which reads calm and gives
 * the eye nothing to catch on. One band of the signature wash per page, with
 * three numbers or one sentence on it, is the cheapest way to buy a stop.
 * Deliberately once: two would be a pattern and nothing would stand out.
 */
export function WashBand({
  stats,
  title,
  body,
  action,
}: {
  stats?: { big: string; small: string }[];
  title?: string;
  body?: string;
  action?: React.ReactNode;
}) {
  return (
    <section className="wash">
      <div className="mx-auto max-w-[1280px] px-6 py-[clamp(56px,7vw,88px)] md:px-8">
        {stats ? (
          <div className="grid gap-10 sm:grid-cols-3">
            {stats.map((s) => (
              <div key={s.small}>
                <p className="display text-6xl leading-none">{s.big}</p>
                <p className="mt-3 max-w-[18rem] text-sm leading-relaxed text-white/80">{s.small}</p>
              </div>
            ))}
          </div>
        ) : null}

        {title ? (
          <div className={clsx("flex flex-wrap items-end justify-between gap-6", stats && "mt-14")}>
            <div className="min-w-0">
              <h2 className="display text-[clamp(1.5rem,3vw,2.25rem)] leading-[1.05]">{title}</h2>
              {body ? <p className="mt-2 max-w-xl text-sm text-white/80">{body}</p> : null}
            </div>
            {action}
          </div>
        ) : null}
      </div>
    </section>
  );
}
