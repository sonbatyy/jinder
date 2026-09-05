"use client";

import { useState, useTransition } from "react";
import { shortlistCandidate, swipeCandidate, undoQueueSwipe } from "@/app/company/actions";
import { CandidateCard } from "@/components/candidate-card";
import { Alert, Badge, Button } from "@/components/ui";
import type { MatchScore } from "@/lib/matching/types";
import type { PublicCandidate } from "@/lib/queries";

export type QueueItem = {
  candidate: PublicCandidate;
  score: MatchScore;
  likedYou: boolean;
  boosted: boolean;
  matched: boolean;
  shortlisted: boolean;
  stage: string | null;
};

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

  const act = (candidateId: string, direction: "RIGHT" | "LEFT", reason?: string) => {
    setError(null);
    setPassingId(null);
    startTransition(async () => {
      const result = await swipeCandidate(roleId, candidateId, direction, reason);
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

      {Object.keys(handled).length > 0 && canSwipe ? (
        <div className="flex justify-end">
          <Button tone="ghost" size="sm" onClick={undo} disabled={pending}>
            ↺ Undo last decision
          </Button>
        </div>
      ) : null}

      {items.map((item) => {
        const decision = handled[item.candidate.id];
        const expanded = expandedId === item.candidate.id;

        return (
          <div key={item.candidate.id} className={decision ? "opacity-55" : undefined}>
            <CandidateCard
              candidate={item.candidate}
              score={item.score}
              expanded={expanded}
              badges={
                <>
                  {item.boosted ? <Badge tone="brand">boosted</Badge> : null}
                  {item.likedYou ? <Badge tone="ok">♥ liked this role</Badge> : null}
                  {item.matched ? <Badge tone="ok">matched</Badge> : null}
                  {item.shortlisted ? <Badge tone="accent">shortlisted</Badge> : null}
                  {item.stage ? <Badge>{item.stage.toLowerCase()}</Badge> : null}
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
                            onClick={() => act(item.candidate.id, "LEFT", reason)}
                            className="rounded-lg border border-border px-2.5 py-1.5 text-xs text-muted hover:bg-surface-2 hover:text-text"
                          >
                            {reason}
                          </button>
                        ))}
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => act(item.candidate.id, "LEFT")}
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
                        onClick={() => setExpandedId(expanded ? null : item.candidate.id)}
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
                                  roleId,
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
                            onClick={() => act(item.candidate.id, "RIGHT")}
                          >
                            ♥ Interested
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
