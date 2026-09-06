"use client";

import { useActionState, useState } from "react";
import { deleteRole, type ActionState } from "../../actions";
import { Alert, Button, Card, CardHeader, Input } from "@/components/ui";

const initial: ActionState = {};

/**
 * Closing beats deleting almost every time, so closing is what this leads with.
 * Deleting is behind the job's own title, typed out, because it is the one
 * action here that takes matches and messages with it.
 */
export function DeleteRole({ roleId, title, matches }: { roleId: string; title: string; matches: number }) {
  const [state, action, pending] = useActionState(deleteRole, initial);
  const [confirm, setConfirm] = useState("");
  const [open, setOpen] = useState(false);

  return (
    <Card className="border-[var(--danger)]/40">
      <CardHeader
        title="Delete this job"
        description="Closing it stops new candidates and keeps everything. Deleting does not."
      />
      <div className="p-5">
        {state.error ? <Alert tone="danger">{state.error}</Alert> : null}

        {matches > 0 ? (
          <p className="text-sm text-muted">
            {matches} {matches === 1 ? "person has" : "people have"} matched with this job, so it
            cannot be deleted. Set its status to closed instead: it stops receiving anybody and every
            conversation stays where it is.
          </p>
        ) : open ? (
          <form action={action} className="space-y-3">
            <input type="hidden" name="roleId" value={roleId} />
            <p className="text-sm text-muted">
              This removes the job, its requirements, its shortlist and everything it has scored.
              Type <span className="font-semibold text-text">{title}</span> to confirm.
            </p>
            <div className="flex flex-wrap gap-2">
              <Input
                name="confirm"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder={title}
                className="max-w-72"
                aria-label={`Type ${title} to confirm`}
              />
              <Button
                type="submit"
                tone="danger"
                disabled={pending || confirm.trim().toLowerCase() !== title.toLowerCase()}
              >
                {pending ? "Deleting…" : "Delete this job"}
              </Button>
              <Button
                type="button"
                tone="ghost"
                onClick={() => {
                  setOpen(false);
                  setConfirm("");
                }}
              >
                Keep it
              </Button>
            </div>
          </form>
        ) : (
          <Button tone="neutral" onClick={() => setOpen(true)}>
            Delete this job
          </Button>
        )}
      </div>
    </Card>
  );
}
