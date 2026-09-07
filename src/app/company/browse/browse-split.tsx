"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { clsx } from "clsx";
import { recordProfileView, shortlistCandidate, swipeCandidate, undoQueueSwipe } from "@/app/company/actions";
import { CandidateCard } from "@/components/candidate-card";
import { Heart } from "@/components/heart";
import { Alert, Avatar, Badge, Button, ScoreRing } from "@/components/ui";
import { MatchMoment } from "@/components/match-moment";
import { HIRING_STEPS, stepOf } from "@/lib/hiring-steps";
import type { QueueItem } from "@/lib/queue-item";
import type { PipelineStage } from "@prisma/client";

/** How long the card takes to leave, and the floor on showing the stamp. */
const EXIT_MS = 360;

const PASS_REASONS = [
  "Not enough experience for this level",
  "Missing a must have skill",
  "Location or work style doesn't work",
  "Salary expectations are out of band",
  "Role was filled or paused",
];

/**
 * The list on one side, one person on the other.
 *
 * A queue of full cards meant reading nine profiles at once and holding none of
 * them, so the list is now a row per person, dense enough to scan, and the
 * whole profile opens beside it. The decision buttons live with the open
 * profile rather than on every row, because deciding is what you do after
 * reading somebody, not while skimming past them.
 */
export function BrowseSplit({
  roleId,
  items,
  canSwipe,
}: {
  roleId: string;
  items: QueueItem[];
  canSwipe: boolean;
}) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.candidate.id ?? null);
  const [handled, setHandled] = useState<Record<string, "RIGHT" | "LEFT">>({});
  const [shortlisted, setShortlisted] = useState<Record<string, boolean>>({});
  const [passing, setPassing] = useState(false);
  /** The card on its way out, and which way it went. */
  const [leaving, setLeaving] = useState<"RIGHT" | "LEFT" | null>(null);
  const [match, setMatch] = useState<{ name: string; roleTitle?: string; matchId: string } | null>(null);
  /** The last decision, kept only long enough to offer taking it back. */
  const [lastCall, setLastCall] = useState<
    { id: string; name: string; direction: "RIGHT" | "LEFT"; roleId: string } | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Somebody you have decided on leaves the list. Undo puts them back.
  const remaining = items.filter((i) => !handled[i.candidate.id]);
  const open = remaining.find((i) => i.candidate.id === openId) ?? null;
  const openRole = open?.roleId ?? roleId;

  const show = (item: QueueItem) => {
    setOpenId(item.candidate.id);
    setPassing(false);
    void recordProfileView(item.roleId ?? roleId, item.candidate.id);
  };

  const act = (direction: "RIGHT" | "LEFT", reason?: string) => {
    if (!open) return;
    const id = open.candidate.id;
    const name = open.candidate.displayName;
    const role = openRole;
    const title = open.roleTitle;
    setPassing(false);
    setError(null);
    setLeaving(direction);
    startTransition(async () => {
      /*
        The exit runs for its own length whatever the server does. Clearing it
        the moment the action resolved meant a fast response wiped the stamp
        before anybody saw it, so the only feedback for most decisions, the
        ones that are not matches, was a row quietly disappearing.
      */
      const [result] = await Promise.all([
        swipeCandidate(role, id, direction, reason),
        new Promise((r) => setTimeout(r, EXIT_MS)),
      ]);
      setLeaving(null);
      setHandled((h) => ({ ...h, [id]: direction }));
      // Move on to the next person nobody has decided on yet.
      const rest = items.filter((i) => i.candidate.id !== id && !handled[i.candidate.id]);
      setOpenId(rest[0]?.candidate.id ?? null);

      if (result?.matched) {
        setLastCall(null);
        setMatch({ name: result.candidateName, roleTitle: result.roleTitle ?? title, matchId: result.matchId });
      } else {
        setLastCall({ id, name, direction, roleId: role });
      }
    });
  };

  /** Put the last person back, both here and in the database. */
  const undo = () => {
    if (!lastCall) return;
    const { id, roleId: role } = lastCall;
    startTransition(async () => {
      const result = await undoQueueSwipe(role);
      if (!result.ok) {
        setError(result.reason ?? "That one cannot be taken back.");
        return;
      }
      setHandled((h) => {
        const next = { ...h };
        delete next[id];
        return next;
      });
      setOpenId(id);
      setLastCall(null);
      setError(null);
    });
  };

  return (
    <div className="space-y-4">
      {error ? <Alert tone="danger">{error}</Alert> : null}

      {/* One line, one action: the decision you just made and a way back. */}
      {lastCall ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface-2 px-4 py-3">
          <p className="text-sm">
            <span className="font-semibold">{lastCall.name}</span>{" "}
            {lastCall.direction === "RIGHT" ? "is on your shortlist." : "was passed on."}
          </p>
          <button
            type="button"
            onClick={undo}
            disabled={pending}
            className="ml-auto rounded-full border border-border-strong px-4 py-1.5 text-sm font-semibold transition-colors hover:bg-surface disabled:opacity-50"
          >
            {pending ? "Putting them back…" : "Undo"}
          </button>
        </div>
      ) : null}

      {match ? (
        <MatchMoment
          name={match.name}
          roleTitle={match.roleTitle}
          matchId={match.matchId}
          href={`/company/matches/${match.matchId}`}
          onClose={() => setMatch(null)}
        />
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[22rem_1fr] lg:items-start">
        {/* The one you are reading, on the right, where there is room for it. */}
        {/*
          The profile scrolls inside its own pane and the decision bar is
          pinned under it. The buttons used to sit at the very bottom of the
          card, past the history and the whole score breakdown, so deciding on
          somebody meant scrolling through everything about them first and the
          controls were off screen the entire time you were reading.

          Both panes are capped at every width and scroll inside themselves,
          so the bar is on screen without the page having to move at all. The
          alternative was leaving the pane tall below the large breakpoint and
          trusting sticky to pin the bar against the page scroll, which puts
          the one control you always need at the mercy of how tall somebody's
          profile happens to be.
        */}
        <div className="order-2 flex max-h-[calc(100dvh-34vh-14rem)] min-w-0 flex-col lg:sticky lg:top-24 lg:max-h-[calc(100dvh-8rem)]">
          {/*
            The card leaves the way it was decided, right for interested and
            left for passed, with the word stamped across it. A decision that
            produces no visible change reads as a click that did not land, and
            most decisions here are not matches, so most of them changed
            nothing on screen at all.
          */}
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          <AnimatePresence mode="wait" initial={false}>
            {open ? (
              <motion.div
                key={open.candidate.id}
                initial={{ x: 0 }}
                animate={
                  leaving
                    ? {
                        x: leaving === "RIGHT" ? 420 : -420,
                        rotate: leaving === "RIGHT" ? 8 : -8,
                        scale: 0.94,
                      }
                    : { x: 0, rotate: 0, scale: 1 }
                }
                transition={{ duration: leaving ? EXIT_MS / 1000 : 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="relative"
              >
                {leaving ? (
                  <motion.span
                    initial={{ scale: 0.6, rotate: leaving === "RIGHT" ? -18 : 18 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.22, ease: "easeOut" }}
                    aria-hidden
                    className={clsx(
                      "pointer-events-none absolute left-1/2 top-16 z-10 -translate-x-1/2 rounded-2xl border-4 px-6 py-2",
                      "display text-3xl leading-none",
                      leaving === "RIGHT"
                        ? "-rotate-12 border-[var(--accent)] text-accent"
                        : "rotate-12 border-[var(--text-faint)] text-faint",
                    )}
                  >
                    {leaving === "RIGHT" ? "Interested" : "Passed"}
                  </motion.span>
                ) : null}

                <CandidateCard
                  key={open.candidate.id}
                  candidate={open.candidate}
                  score={open.score}
                  expanded
                  badges={
                    <>
                      {open.roleTitle ? <Badge tone="trust">for {open.roleTitle}</Badge> : null}
                      {open.boosted ? <Badge tone="brand">boosted</Badge> : null}
                      {open.likedYou ? (
                        <Badge tone="ok">
                          <Heart size={11} className="mr-1" />
                          liked this role
                        </Badge>
                      ) : null}
                      {open.matched ? <Badge tone="ok">matched</Badge> : null}
                      {!open.score.eligible ? <Badge tone="warn">below the bar</Badge> : null}
                    </>
                  }
                />
              </motion.div>
            ) : (
              <div className="rounded-2xl border border-dashed border-border-strong px-6 py-16 text-center">
                <p className="font-medium">Nobody left in this queue</p>
                <p className="mt-1 text-sm text-muted">
                  You have been through everybody here. Undo the last one, or pick another job.
                </p>
              </div>
            )}
          </AnimatePresence>
          </div>

          {open && canSwipe ? (
            <div className="sticky bottom-0 z-20 mt-3 rounded-2xl border border-border bg-[var(--bg)]/95 p-3 backdrop-blur-md">
              {passing ? (
                <div className="space-y-2">
                  <p className="text-sm font-medium">Why are you passing? It helps them.</p>
                  <div className="flex flex-wrap gap-2">
                    {PASS_REASONS.map((reason) => (
                      <button
                        key={reason}
                        type="button"
                        disabled={pending}
                        onClick={() => act("LEFT", reason)}
                        className="rounded-lg border border-border px-2.5 py-1.5 text-xs text-muted hover:bg-surface-2 hover:text-text"
                      >
                        {reason}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => act("LEFT")}
                      className="rounded-lg px-2.5 py-1.5 text-xs text-faint hover:text-text"
                    >
                      Skip the reason
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    tone="neutral"
                    size="sm"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        const next = !(shortlisted[open.candidate.id] ?? open.shortlisted);
                        setShortlisted((sl) => ({ ...sl, [open.candidate.id]: next }));
                        await shortlistCandidate(openRole, open.candidate.id, next);
                      })
                    }
                  >
                    {(shortlisted[open.candidate.id] ?? open.shortlisted) ? "★ Shortlisted" : "☆ Shortlist"}
                  </Button>
                  <Button tone="neutral" size="sm" disabled={pending} onClick={() => setPassing(true)}>
                    ✕ Pass
                  </Button>
                  <Button tone="like" size="sm" disabled={pending} onClick={() => act("RIGHT")}>
                    <Heart size={15} />
                    Interested
                  </Button>
                  {lastCall ? (
                    <Button
                      tone="ghost"
                      size="sm"
                      disabled={pending}
                      onClick={undo}
                      title={`Put ${lastCall.name} back`}
                    >
                      ↺ Undo
                    </Button>
                  ) : null}
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* The list you scan, on the left, where the eye starts. */}
        {/*
          The list scrolls in its own region at every width too. Uncapped below
          the large breakpoint it rendered all hundred and forty rows into the
          page, which pushed the profile and its decision bar eleven thousand
          pixels down: the bar was pinned correctly, to the bottom of a pane
          nobody could reach.
        */}
        <ul className="order-1 max-h-[34vh] space-y-1.5 overflow-y-auto pr-1 lg:max-h-[calc(100dvh-11rem)]">
          {remaining.map((item) => {
            const person = item.candidate;
            const isOpen = person.id === openId;
            const step = item.stage
              ? HIRING_STEPS.find((s) => s.key === stepOf(item.stage as PipelineStage, item.matched))
              : null;
            return (
              <li key={person.id}>
                <button
                  type="button"
                  onClick={() => show(item)}
                  aria-current={isOpen ? "true" : undefined}
                  className={clsx(
                    "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors",
                    isOpen
                      ? "border-[var(--accent)] bg-accent-soft"
                      : "border-border bg-surface hover:bg-surface-2",
                  )}
                >
                  <Avatar name={person.displayName} src={person.photoUrl} size={40} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{person.displayName}</p>
                    <p className="truncate text-xs text-muted">{person.headline}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {item.likedYou ? (
                        <span className="text-[11px] font-semibold text-accent">
                          <Heart size={10} className="mr-0.5" />
                          liked you
                        </span>
                      ) : null}
                      {item.roleTitle ? (
                        <span className="truncate text-[11px] text-faint">{item.roleTitle}</span>
                      ) : null}
                      {step ? (
                        <span className="text-[11px] text-faint">{step.label.toLowerCase()}</span>
                      ) : null}
                    </div>
                  </div>
                  <ScoreRing score={item.score.score} size={38} label={`${item.score.score} out of 100`} />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
