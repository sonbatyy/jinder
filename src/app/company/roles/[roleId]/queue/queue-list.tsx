"use client";

import { useState, useTransition } from "react";
import { recordProfileView, shortlistCandidate, swipeCandidate, undoQueueSwipe } from "@/app/company/actions";
import { CandidateCard } from "@/components/candidate-card";
import { Alert, Badge, Button } from "@/components/ui";
import { HIRING_STEPS, stepOf } from "@/lib/hiring-steps";
import type { MatchScore } from "@/lib/matching/types";
import type { PublicCandidate } from "@/lib/queries";
import type { PipelineStage } from "@prisma/client";
import { Heart } from "@/components/heart";

export type QueueItem = {
  candidate: PublicCandidate;
  score: MatchScore;
  likedYou: boolean;
  boosted: boolean;
  matched: boolean;
  shortlisted: boolean;
  stage: string | null;
  /** Set only when the list spans several roles, so each card acts on its own. */
  roleId?: string;
  roleTitle?: string;
};

function stepLabel(stage: string | null, matched: boolean) {
  if (!stage) return null;
  const key = stepOf(stage as PipelineStage, matched);
  return HIRING_STEPS.find((s) => s.key === key)?.label ?? null;
}

const PASS_REASONS = [
  "Not enough experience for this level",
  "Missing a must have skill",
  "Location or work style doesn't work",
  "Salary expectations are out of band",
  "Role was filled or paused",
];

export function QueueList({
  roleId,
  items,
  canSwipe,
}: {
  /** The role every card belongs to, unless a card names its own. */
  roleId: string;
  items: QueueItem[];
  canSwipe: boolean;
}) {
  const [handled, setHandled] = useState<Record<string, "RIGHT" | "LEFT">>({});
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [passingId, setPassingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Undo walks back the last swipe on one role, so it is only offered when
  // every card on screen belongs to the same role.
  const multiRole = items.some((i) => i.roleId && i.roleId !== roleId);

  const act = (
    candidateId: string,
    direction: "RIGHT" | "LEFT",
    reason?: string,
    forRole: string = roleId,
  ) => {
    setError(null);
    setPassingId(null);
    startTransition(async () => {
      const result = await swipeCandidate(forRole, candidateId, direction, reason);
      setHandled((h) => ({ ...h, [candidateId]: direction }));
      if (result?.matched) setToast(`It's a match with ${result.candidateName}. The chat is open.`);
    });
  };

  const undo = () => {
    startTransition(async () => {
      const result = await undoQueueSwipe(roleId);
      if (result.ok) setHandled({});
      else setError(result.reason ?? "Nothing to undo.");
    });
  };

  return (
    <div className="space-y-4">
      {error ? <Alert tone="danger">{error}</Alert> : null}
      {toast ? <Alert tone="ok">{toast}</Alert> : null}

      {Object.keys(handled).length > 0 && canSwipe && !multiRole ? (
        <div className="flex justify-end">
          <Button tone="ghost" size="sm" onClick={undo} disabled={pending}>
            ↺ Undo last decision
          </Button>
        </div>
      ) : null}

      {items.map((item) => {
        const decision = handled[item.candidate.id];
        const expanded = expandedId === item.candidate.id;
        const cardRole = item.roleId ?? roleId;
        const step = stepLabel(item.stage, item.matched);

        return (
          <div key={item.candidate.id} className={decision ? "opacity-55" : undefined}>
            <CandidateCard
              candidate={item.candidate}
              score={item.score}
              expanded={expanded}
              badges={
                <>
                  {item.boosted ? <Badge tone="brand">boosted</Badge> : null}
                  {item.likedYou ? (
                    <Badge tone="ok">
                      <Heart size={11} className="mr-1" />
                      liked this role
                    </Badge>
                  ) : null}
                  {item.matched ? <Badge tone="ok">matched</Badge> : null}
                  {item.roleTitle ? <Badge tone="trust">for {item.roleTitle}</Badge> : null}
                  {item.shortlisted ? <Badge tone="accent">shortlisted</Badge> : null}
                  {step ? <Badge>{step.toLowerCase()}</Badge> : null}
                  {!item.score.eligible ? <Badge tone="warn">below the bar</Badge> : null}
                </>
              }
              actions={
                <div className="space-y-3">
                  {passingId === item.candidate.id ? (
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Why are you passing? (optional, helps them)</p>
                      <div className="flex flex-wrap gap-2">
                        {PASS_REASONS.map((reason) => (
                          <button
                            key={reason}
                            type="button"
                            disabled={pending}
                            onClick={() => act(item.candidate.id, "LEFT", reason, cardRole)}
                            className="rounded-lg border border-border px-2.5 py-1.5 text-xs text-muted hover:bg-surface-2 hover:text-text"
                          >
                            {reason}
                          </button>
                        ))}
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => act(item.candidate.id, "LEFT", undefined, cardRole)}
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
                        onClick={() => {
                          const opening = !expanded;
                          setExpandedId(opening ? item.candidate.id : null);
                          // Opening the full profile is the read the candidate
                          // is told about. The action rate limits itself, so
                          // reopening the same card is not a second view.
                          if (opening) void recordProfileView(cardRole, item.candidate.id);
                        }}
                      >
                        {expanded ? "Less" : "Full profile"}
                      </Button>
                      {canSwipe ? (
                        <>
                          <Button
                            tone="neutral"
                            size="sm"
                            disabled={pending || !!decision}
                            onClick={() =>
                              startTransition(async () => {
                                await shortlistCandidate(
                                  cardRole,
                                  item.candidate.id,
                                  !item.shortlisted,
                                );
                              })
                            }
                          >
                            {item.shortlisted ? "★ Shortlisted" : "☆ Shortlist"}
                          </Button>
                          <Button
                            tone="neutral"
                            size="sm"
                            disabled={pending || !!decision}
                            onClick={() => setPassingId(item.candidate.id)}
                          >
                            ✕ Pass
                          </Button>
                          <Button
                            tone="like"
                            size="sm"
                            disabled={pending || !!decision}
                            onClick={() => act(item.candidate.id, "RIGHT", undefined, cardRole)}
                          >
                            <Heart size={15} />
                            Interested
                          </Button>
                        </>
                      ) : null}
                      {decision ? (
                        <span className="self-center text-sm text-muted">
                          {decision === "RIGHT" ? "Interest recorded" : "Passed"}
                        </span>
                      ) : null}
                    </div>
                  )}
                </div>
              }
            />
          </div>
        );
      })}
    </div>
  );
}
