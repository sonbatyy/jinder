"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { motion } from "motion/react";
import { clsx } from "clsx";
import { finishCompanyOnboarding } from "../actions";
import { TITLE_GROUPS } from "@/lib/job-titles";
import { PLANS } from "@/lib/plans";
import { ROLE_BLURBS, ROLE_LABELS } from "@/lib/permissions";
import { fitNote, monthlyTotal, planFits, recommendPlan } from "@/lib/onboarding";
import { Alert, Badge, Button, Card, Input, Select } from "@/components/ui";

type InviteRole = "HIRING_LEAD" | "HIRING_MANAGER" | "OBSERVER";
type Invite = { email: string; name: string; role: InviteRole };

const STEPS = ["Your team", "What you are hiring for", "Your plan"] as const;

const blank = (): Invite => ({ email: "", name: "", role: "HIRING_MANAGER" });

/**
 * Three questions, in the order they have consequences.
 *
 * Who else needs an account and how many positions you are running are the two
 * things a plan is priced on, so both are asked before any price is shown. The
 * plan step then has real numbers to work with instead of asking you to guess
 * which tier you will grow into.
 */
export function CompanyOnboardingFlow({ companyName }: { companyName: string }) {
  const [step, setStep] = useState(0);
  const [invites, setInvites] = useState<Invite[]>([blank()]);
  const [jobs, setJobs] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const filled = invites.filter((i) => i.email.trim());
  const seats = 1 + filled.length;
  const roleCount = Math.max(1, jobs.length);
  const recommended = useMemo(() => recommendPlan(seats, roleCount), [seats, roleCount]);

  const submit = (plan: (typeof PLANS)[number]["id"]) => {
    setError(null);
    startTransition(async () => {
      const result = await finishCompanyOnboarding({
        invites: filled.map((i) => ({ ...i, email: i.email.trim(), name: i.name.trim() })),
        jobs,
        plan,
      });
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
        {step === 0 ? (
          <TeamStep
            invites={invites}
            setInvites={setInvites}
            onNext={() => setStep(1)}
            onSkip={() => {
              setInvites([blank()]);
              setStep(1);
            }}
          />
        ) : null}

        {step === 1 ? (
          <JobsStep
            jobs={jobs}
            setJobs={setJobs}
            onBack={() => setStep(0)}
            onNext={() => setStep(2)}
          />
        ) : null}

        {step === 2 ? (
          <PlanStep
            companyName={companyName}
            seats={seats}
            jobs={jobs}
            recommended={recommended.id}
            pending={pending}
            onBack={() => setStep(1)}
            onChoose={submit}
          />
        ) : null}
      </motion.div>
    </div>
  );
}

// ------------------------------------------------------------------ step one

function TeamStep({
  invites,
  setInvites,
  onNext,
  onSkip,
}: {
  invites: Invite[];
  setInvites: (next: Invite[]) => void;
  onNext: () => void;
  onSkip: () => void;
}) {
  const patch = (index: number, part: Partial<Invite>) =>
    setInvites(invites.map((row, i) => (i === index ? { ...row, ...part } : row)));

  const filled = invites.filter((i) => i.email.trim());
  const valid = filled.every((i) => /.+@.+\..+/.test(i.email.trim()));

  return (
    <Card className="overflow-hidden">
      <header className="border-b border-border bg-brand-soft px-5 py-5 sm:px-7">
        <h2 className="text-lg font-semibold tracking-tight">Who else is hiring with you?</h2>
        <p className="mt-1 text-sm text-muted">
          Add them now and they are waiting when you pick a plan. Nobody is charged for a seat until
          you choose one, and you can skip this and add people whenever you like.
        </p>
      </header>

      <div className="space-y-4 p-5 sm:p-7">
        {invites.map((invite, i) => (
          <div key={i} className="grid gap-3 sm:grid-cols-[1.4fr_1fr_1fr_auto] sm:items-end">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">Work email</span>
              <Input
                type="email"
                value={invite.email}
                onChange={(e) => patch(i, { email: e.target.value })}
                placeholder="colleague@company.com"
                autoComplete="off"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">Name</span>
              <Input
                value={invite.name}
                onChange={(e) => patch(i, { name: e.target.value })}
                placeholder="Optional"
                autoComplete="off"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">Access</span>
              <Select
                value={invite.role}
                onChange={(e) => patch(i, { role: e.target.value as InviteRole })}
              >
                {(["HIRING_LEAD", "HIRING_MANAGER", "OBSERVER"] as const).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </Select>
            </label>
            <button
              type="button"
              onClick={() => setInvites(invites.length === 1 ? [blank()] : invites.filter((_, j) => j !== i))}
              className="h-11 rounded-xl px-3 text-sm text-muted hover:bg-surface-2 hover:text-text"
            >
              Remove
            </button>
          </div>
        ))}

        <div className="rounded-xl bg-surface-2 p-4 text-xs leading-relaxed text-muted">
          {(["HIRING_LEAD", "HIRING_MANAGER", "OBSERVER"] as const).map((r) => (
            <p key={r}>
              <span className="font-semibold text-text">{ROLE_LABELS[r]}:</span> {ROLE_BLURBS[r]}
            </p>
          ))}
          <p className="mt-2">
            You are the owner, so only you can change these later. Nobody picks their own access.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button type="button" tone="neutral" size="sm" onClick={() => setInvites([...invites, blank()])}>
            Add another
          </Button>
          <div className="ml-auto flex flex-wrap gap-3">
            <Button type="button" tone="ghost" onClick={onSkip}>
              Skip for now
            </Button>
            <Button type="button" onClick={onNext} disabled={!valid}>
              {filled.length ? `Continue with ${filled.length}` : "Continue"}
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

// ------------------------------------------------------------------ step two

function JobsStep({
  jobs,
  setJobs,
  onBack,
  onNext,
}: {
  jobs: string[];
  setJobs: (next: string[]) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();

  const groups = TITLE_GROUPS.map((g) => ({
    group: g.group,
    titles: needle ? g.titles.filter((t) => t.toLowerCase().includes(needle)) : g.titles,
  })).filter((g) => g.titles.length);

  const toggle = (title: string) =>
    setJobs(jobs.includes(title) ? jobs.filter((t) => t !== title) : [...jobs, title]);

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
          <Button type="button" tone="ghost" onClick={onBack}>
            Back
          </Button>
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

// ---------------------------------------------------------------- step three

function PlanStep({
  companyName,
  seats,
  jobs,
  recommended,
  pending,
  onBack,
  onChoose,
}: {
  companyName: string;
  seats: number;
  jobs: string[];
  recommended: string;
  pending: boolean;
  onBack: () => void;
  onChoose: (plan: (typeof PLANS)[number]["id"]) => void;
}) {
  const roleCount = Math.max(1, jobs.length);

  return (
    <div className="space-y-5">
      <Card className="p-5 sm:p-7">
        <h2 className="text-lg font-semibold tracking-tight">What {companyName} asked for</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-surface-2 p-4">
            <p className="text-sm text-muted">Seats</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{seats}</p>
            <p className="mt-1 text-xs text-faint">You, plus {seats - 1} invited.</p>
          </div>
          <div className="rounded-xl bg-surface-2 p-4">
            <p className="text-sm text-muted">Positions</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{jobs.length}</p>
            <p className="mt-1 text-xs text-faint">
              {jobs.length ? jobs.slice(0, 3).join(", ") : "None picked yet, so one is assumed."}
            </p>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {PLANS.map((plan) => {
          const fits = planFits(plan, seats, roleCount);
          const isRecommended = plan.id === recommended;
          return (
            <Card
              key={plan.id}
              className={clsx(
                "flex flex-col p-5 transition-shadow",
                isRecommended ? "ring-2 ring-[var(--accent)]" : "",
                !fits ? "opacity-70" : "",
              )}
            >
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{plan.name}</h3>
                    {isRecommended ? <Badge tone="accent">Fits what you asked for</Badge> : null}
                    {!fits ? <Badge tone="warn">Too small</Badge> : null}
                  </div>
                  <p className="mt-0.5 text-sm text-muted">{plan.tagline}</p>
                </div>
                <p className="shrink-0 text-right">
                  <span className="text-2xl font-semibold tabular-nums">
                    €{monthlyTotal(plan, seats)}
                  </span>
                  <span className="block text-xs text-faint">per month</span>
                </p>
              </div>

              <p className="mt-3 text-sm text-muted">{fitNote(plan, seats, roleCount)}</p>

              <ul className="mt-3 space-y-1 text-sm text-muted">
                {plan.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>

              <div className="mt-auto pt-4">
                <Button
                  type="button"
                  tone={isRecommended ? "brand" : "neutral"}
                  className="w-full"
                  disabled={pending}
                  onClick={() => onChoose(plan.id)}
                >
                  {pending
                    ? "Setting up…"
                    : plan.id === "FREE"
                      ? "Start free"
                      : `Choose ${plan.name}`}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" tone="ghost" onClick={onBack} disabled={pending}>
          Back
        </Button>
        <p className="text-xs text-faint">
          Free never expires and needs no card. Anything paid opens a checkout you can cancel out of,
          and your invites and positions are saved either way.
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
