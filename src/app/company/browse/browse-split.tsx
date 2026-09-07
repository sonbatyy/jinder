"use client";

import { useState, useTransition } from "react";
import { clsx } from "clsx";
import { recordProfileView, shortlistCandidate, swipeCandidate, undoQueueSwipe } from "@/app/company/actions";
import { CandidateCard } from "@/components/candidate-card";
import { Heart } from "@/components/heart";
import { Alert, Avatar, Badge, Button, ScoreRing } from "@/components/ui";
import { MatchMoment } from "@/components/match-moment";
import { HIRING_STEPS, stepOf } from "@/lib/hiring-steps";
import type { QueueItem } from "@/lib/queue-item";
import type { PipelineStage } from "@prisma/client";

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
    startTransition(async () => {
      const result = await swipeCandidate(role, id, direction, reason);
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
        <div className="order-2 min-w-0 lg:sticky lg:top-24">
          {open ? (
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
              actions={
                canSwipe ? (
                  passing ? (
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
                    <div className="flex flex-wrap gap-2">
                      <Button
                        tone="neutral"
                        size="sm"
                        disabled={pending}
                        onClick={() =>
                          startTransition(async () => {
                            const next = !(shortlisted[open.candidate.id] ?? open.shortlisted);
                            setShortlisted((s) => ({ ...s, [open.candidate.id]: next }));
                            await shortlistCandidate(openRole, open.candidate.id, next);
                          })
                        }
                      >
                        {(shortlisted[open.candidate.id] ?? open.shortlisted)
                          ? "★ Shortlisted"
                          : "☆ Shortlist"}
                      </Button>
                      <Button tone="neutral" size="sm" disabled={pending} onClick={() => setPassing(true)}>
                        ✕ Pass
                      </Button>
                      <Button tone="like" size="sm" disabled={pending} onClick={() => act("RIGHT")}>
                        <Heart size={15} />
                        Interested
                      </Button>
                    </div>
                  )
                ) : null
              }
            />
          ) : (
            <div className="rounded-2xl border border-dashed border-border-strong px-6 py-16 text-center">
              <p className="font-medium">Nobody open</p>
              <p className="mt-1 text-sm text-muted">
                Pick somebody from the list to read them properly.
              </p>
            </div>
          )}
        </div>

        {/* The list you scan, on the left, where the eye starts. */}
        <ul className="order-1 space-y-1.5 lg:max-h-[calc(100dvh-11rem)] lg:overflow-y-auto lg:pr-1">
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
