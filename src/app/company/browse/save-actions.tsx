"use client";

import { useState, useTransition } from "react";
import { clsx } from "clsx";
import { addSavedToRole, saveCandidate } from "@/app/company/actions";
import { Button } from "@/components/ui";
import { Heart } from "@/components/heart";

/**
 * What you can do with somebody when no role is selected.
 *
 * You can always save them. Attaching them to a role is the step that can
 * actually produce a match, so it is offered right here rather than making
 * you go and find the queue.
 */
export function SaveActions({
  candidateId,
  saved,
  roles,
  canAct,
}: {
  candidateId: string;
  saved: boolean;
  roles: { id: string; title: string }[];
  canAct: boolean;
}) {
  const [isSaved, setIsSaved] = useState(saved);
  const [note, setNote] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!canAct) {
    return <p className="text-sm text-muted">Your role can look but not act on candidates.</p>;
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        tone={isSaved ? "like" : "neutral"}
        size="sm"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const next = !isSaved;
            setIsSaved(next);
            setNote(null);
            await saveCandidate(candidateId, next);
          })
        }
      >
        <Heart size={15} filled={isSaved} className="mr-1.5" />
        {isSaved ? "Saved" : "Save"}
      </Button>

      {roles.length ? (
        <select
          defaultValue=""
          disabled={pending}
          aria-label="Add to a role"
          onChange={(e) => {
            const roleId = e.target.value;
            if (!roleId) return;
            const title = roles.find((r) => r.id === roleId)?.title;
            e.currentTarget.value = "";
            startTransition(async () => {
              const result = await addSavedToRole(candidateId, roleId);
              setNote(
                result?.matched
                  ? `Match on ${title}. The chat is open.`
                  : `Added to ${title}. They match if they like it back.`,
              );
            });
          }}
          className="h-9 rounded-full border border-border-strong bg-surface px-3 text-sm"
        >
          <option value="">Add to a role…</option>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.title}
            </option>
          ))}
        </select>
      ) : (
        <span className="text-sm text-muted">
          Open a role to be able to match with people.
        </span>
      )}

      {note ? (
        <span className={clsx("text-sm", /Match on/.test(note) ? "text-accent" : "text-muted")}>
          {note}
        </span>
      ) : null}
    </div>
  );
}
