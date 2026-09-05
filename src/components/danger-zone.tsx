"use client";

import { useState, useTransition } from "react";
import { deleteMyAccount } from "@/lib/privacy-actions";
import { Alert, Button, Card, CardHeader, Input } from "@/components/ui";

export function DangerZone() {
  const [confirm, setConfirm] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <Card className="border-[var(--danger)]/40">
      <CardHeader
        title="Your data"
        description="Take it with you, or close the account entirely."
      />
      <div className="space-y-5 p-5">
        <div>
          <p className="text-sm font-medium">Export everything</p>
          <p className="mt-0.5 text-sm text-muted">
            A JSON file with your profile, swipes, matches, messages and consent history.
          </p>
          <a
            href="/api/me/export"
            className="mt-2 inline-flex h-9 items-center rounded-xl border border-border-strong px-3 text-sm font-medium hover:bg-surface-2"
          >
            Download my data
          </a>
        </div>

        <div className="border-t border-border pt-5">
          <p className="text-sm font-medium">Delete my account</p>
          <p className="mt-0.5 text-sm text-muted">
            Your profile is scrubbed and the account is closed. Messages you sent become
            &quot;deleted&quot; in conversations you were part of. This cannot be undone.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Input
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Type DELETE to confirm"
              className="max-w-56"
              aria-label="Type DELETE to confirm"
            />
            <Button
              tone="danger"
              disabled={confirm !== "DELETE" || pending}
              onClick={() => startTransition(() => void deleteMyAccount())}
            >
              {pending ? "Deleting…" : "Delete account"}
            </Button>
          </div>
          {confirm && confirm !== "DELETE" ? (
            <div className="mt-2">
              <Alert tone="warn">Type DELETE exactly to enable the button.</Alert>
            </div>
          ) : null}
        </div>
      </div>
    </Card>
  );
}
