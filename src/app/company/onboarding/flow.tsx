"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition, type Dispatch, type SetStateAction } from "react";
import { motion } from "motion/react";
import { clsx } from "clsx";
import { finishCompanyOnboarding } from "../actions";
import { TITLE_GROUPS } from "@/lib/job-titles";
import { PLANS } from "@/lib/plans";
import { fitNote, monthlyTotal, planFits, recommendPlan } from "@/lib/onboarding";
import { Alert, Badge, Button, Card, Input } from "@/components/ui";

const STEPS = ["What you are hiring for", "Your plan"] as const;

/**
 * Two questions, and only the ones that change the price.
 *
 * Inviting people used to be the first question, which was backwards: a free
 * account has one seat, so every invite made here had to sit and wait for a
 * plan that had not been chosen yet. Seats are bought on the plan step and the
 * team is invited straight after, when there is somewhere for them to land.
 */
export function CompanyOnboardingFlow({ companyName }: { companyName: string }) {
  const [step, setStep] = useState(0);
  const [jobs, setJobs] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const roleCount = Math.max(1, jobs.length);
  const recommended = useMemo(() => recommendPlan(1, roleCount), [roleCount]);

  const submit = (plan: (typeof PLANS)[number]["id"]) => {
    setError(null);
    startTransition(async () => {
      const result = await finishCompanyOnboarding({ jobs, plan });
      if (!result.ok) setError(result.error);
      else router.push(result.next);
    });
  };

  return (
    <div className="space-y-6">
      <Steps index={step} />

      {error ? <Alert tone="danger">{error}</Alert> : null}

      {/*
        A keyed remount rather than AnimatePresence, and it moves without
        fading. Nothing worth watching happens on the way out, and animating
        opacity means a stalled animation frame (a backgrounded tab, for one)
        leaves the whole step invisible. Sliding cannot hide anything.
      */}
      <motion.div
        key={step}
        initial={{ y: 12 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
      >
        {step === 0 ? <JobsStep jobs={jobs} setJobs={setJobs} onNext={() => setStep(1)} /> : null}

        {step === 1 ? (
          <PlanStep
            companyName={companyName}
            jobs={jobs}
            recommended={recommended.id}
            pending={pending}
            onBack={() => setStep(0)}
            onChoose={submit}
          />
        ) : null}
      </motion.div>
    </div>
  );
}

// ------------------------------------------------------------------ step one

function JobsStep({
  jobs,
  setJobs,
  onNext,
}: {
  jobs: string[];
  /** The setter itself, so two quick clicks both land. */
  setJobs: Dispatch<SetStateAction<string[]>>;
  onNext: () => void;
}) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();

  const groups = TITLE_GROUPS.map((g) => ({
    group: g.group,
    titles: needle ? g.titles.filter((t) => t.toLowerCase().includes(needle)) : g.titles,
  })).filter((g) => g.titles.length);

  // Functional update, not a new array built from the render's copy: clicking
  // three chips before React re-renders otherwise keeps only the last one.
  const toggle = (title: string) =>
    setJobs((current) =>
      current.includes(title) ? current.filter((t) => t !== title) : [...current, title],
    );

  return (
    <Card className="overflow-hidden">
      <header className="border-b border-border bg-brand-soft px-5 py-5 sm:px-7">
        <h2 className="text-lg font-semibold tracking-tight">What are you hiring for?</h2>
        <p className="mt-1 text-sm text-muted">
          Pick every position you expect to run this year, not only the urgent one. Each becomes a
          draft role account you fill in when you are ready, and drafts cost nothing.
        </p>
      </header>

      <div className="space-y-5 p-5 sm:p-7">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search titles"
          aria-label="Search job titles"
        />

        {jobs.length ? (
          <div className="flex flex-wrap gap-2">
            {jobs.map((title) => (
              <button
                key={title}
                type="button"
                onClick={() => toggle(title)}
                className="rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-white"
              >
                {title} ✕
              </button>
            ))}
          </div>
        ) : null}

        <div className="scroll-thin max-h-80 space-y-4 overflow-y-auto pr-1">
          {groups.map((g) => (
            <section key={g.group}>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-faint">
                {g.group}
              </h3>
              <div className="flex flex-wrap gap-2">
                {g.titles.map((title) => {
                  const on = jobs.includes(title);
                  return (
                    <button
                      key={title}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(title)}
                      className={clsx(
                        "rounded-full border px-3 py-1.5 text-sm transition-colors",
                        on
                          ? "border-transparent bg-accent-soft font-semibold text-accent"
                          : "border-border-strong text-muted hover:text-text",
                      )}
                    >
                      {title}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
          {groups.length === 0 ? (
            <p className="py-6 text-center text-sm text-faint">
              No title matches that. You can create a role with any title later.
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
          <div className="ml-auto flex flex-wrap gap-3">
            <Button type="button" tone="ghost" onClick={onNext}>
              Skip for now
            </Button>
            <Button type="button" onClick={onNext}>
              {jobs.length ? `Continue with ${jobs.length}` : "Continue"}
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

// ------------------------------------------------------------------ step two

function PlanStep({
  companyName,
  jobs,
  recommended,
  pending,
  onBack,
  onChoose,
}: {
  companyName: string;
  jobs: string[];
  recommended: string;
  pending: boolean;
  onBack: () => void;
  onChoose: (plan: (typeof PLANS)[number]["id"]) => void;
}) {
  const roleCount = Math.max(1, jobs.length);
  const [picked, setPicked] = useState<string>(recommended);
  const chosen = PLANS.find((p) => p.id === picked) ?? PLANS[0];

  return (
    <div className="space-y-5">
      <Card className="p-5 sm:p-7">
        <h2 className="text-lg font-semibold tracking-tight">What {companyName} asked for</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-surface-2 p-4">
            <p className="text-sm text-muted">Positions</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{jobs.length}</p>
            <p className="mt-1 text-xs text-faint">
              {jobs.length ? jobs.slice(0, 3).join(", ") : "None picked yet, so one is assumed."}
            </p>
          </div>
          <div className="rounded-xl bg-surface-2 p-4">
            <p className="text-sm text-muted">Seats</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">
              {chosen.includedSeats}
            </p>
            <p className="mt-1 text-xs text-faint">
              Included in {chosen.name}. Invite your team straight after this.
            </p>
          </div>
        </div>
      </Card>

      {/*
        The whole card is the control, not the button inside it. Hover lifts
        any of them, clicking one picks it, and a single button underneath does
        the thing, so there is one action on the step rather than four.
      */}
      <div
        role="radiogroup"
        aria-label="Choose a plan"
        className="grid gap-4 lg:grid-cols-2"
      >
        {PLANS.map((plan) => {
          const fits = planFits(plan, 1, roleCount);
          const isPicked = plan.id === picked;
          return (
            <div
              key={plan.id}
              role="radio"
              tabIndex={0}
              aria-checked={isPicked}
              onClick={() => setPicked(plan.id)}
              onKeyDown={(e) => {
                if (e.key === " " || e.key === "Enter") {
                  e.preventDefault();
                  setPicked(plan.id);
                }
              }}
              className={clsx(
                "flex cursor-pointer flex-col rounded-2xl border bg-surface p-5 text-left",
                "transition-[transform,box-shadow,border-color] duration-200 ease-out",
                "hover:-translate-y-0.5 hover:border-[var(--accent)] hover:shadow-[var(--shadow-pop)]",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]",
                isPicked
                  ? "border-[var(--accent)] shadow-[var(--shadow-pop)] ring-2 ring-[var(--accent)]"
                  : "border-border",
              )}
            >
              <div className="flex items-start gap-3">
                <span
                  aria-hidden
                  className={clsx(
                    "mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                    isPicked ? "border-[var(--accent)] bg-accent" : "border-[var(--border-strong)]",
                  )}
                >
                  {isPicked ? <span className="size-1.5 rounded-full bg-white" /> : null}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{plan.name}</h3>
                    {plan.id === recommended ? (
                      <Badge tone="accent">Fits what you asked for</Badge>
                    ) : null}
                    {!fits ? <Badge tone="warn">Too small</Badge> : null}
                  </div>
                  <p className="mt-0.5 text-sm text-muted">{plan.tagline}</p>
                </div>

                <p className="shrink-0 text-right">
                  <span className="text-2xl font-semibold tabular-nums">
                    €{monthlyTotal(plan, plan.includedSeats)}
                  </span>
                  <span className="block text-xs text-faint">per month</span>
                </p>
              </div>

              <p className="mt-3 text-sm text-muted">{fitNote(plan, 1, roleCount)}</p>

              <ul className="mt-3 space-y-1 text-sm text-muted">
                {plan.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <Button
        type="button"
        size="lg"
        className="w-full"
        disabled={pending}
        onClick={() => onChoose(chosen.id)}
      >
        {pending
          ? "Setting up…"
          : chosen.id === "FREE"
            ? "Start free"
            : `Continue with ${chosen.name}, €${chosen.priceMonthly} a month`}
      </Button>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" tone="ghost" onClick={onBack} disabled={pending}>
          Back
        </Button>
        <p className="text-xs text-faint">
          Free never expires and needs no card. Anything paid opens a checkout you can cancel out of,
          and the positions you picked are saved either way.
        </p>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------- indicator

function Steps({ index }: { index: number }) {
  return (
    <ol className="flex flex-wrap items-center gap-2 text-sm">
      {STEPS.map((label, i) => (
        <li key={label} className="flex items-center gap-2">
          <span
            className={clsx(
              "flex size-6 items-center justify-center rounded-full text-xs font-semibold",
              i < index
                ? "bg-accent-soft text-accent"
                : i === index
                  ? "bg-accent text-white"
                  : "bg-surface-2 text-faint",
            )}
          >
            {i < index ? "✓" : i + 1}
          </span>
          <span className={clsx(i === index ? "font-semibold" : "text-faint")}>{label}</span>
          {i < STEPS.length - 1 ? <span className="mx-1 h-px w-6 bg-border" aria-hidden /> : null}
        </li>
      ))}
    </ol>
  );
}
