"use client";

import { useState, useTransition } from "react";
import { deleteMyAccount } from "@/lib/privacy-actions";
import { logOut } from "@/app/(auth)/actions";
import { Alert, Button, Input } from "@/components/ui";

/**
 * The bottom of the settings page, in the order a phone app puts it: the
 * everyday action first, then the one you can undo, then the one you cannot,
 * behind a word you have to type.
 */
export function DangerZone() {
  const [confirm, setConfirm] = useState("");
  const [asking, setAsking] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <div className="space-y-3 pt-2 text-center">
      <form action={logOut}>
        <button
          type="submit"
          className="w-full rounded-2xl border border-border bg-surface px-5 py-3.5 text-sm font-semibold transition-colors hover:bg-surface-2"
        >
          Log out
        </button>
      </form>

      <a
        href="/api/me/export"
        className="block w-full rounded-2xl border border-border bg-surface px-5 py-3.5 text-sm font-semibold transition-colors hover:bg-surface-2"
      >
        Download my data
      </a>
      <p className="px-1 text-xs leading-relaxed text-faint">
        A JSON file with your profile, swipes, matches, messages and consent history. Yours to keep.
      </p>

      {asking ? (
        <div className="rounded-2xl border border-[var(--danger)]/40 bg-surface p-5 text-left">
          <p className="text-sm font-semibold text-[var(--danger)]">Delete your account</p>
          <p className="mt-1 text-sm text-muted">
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
            <Button tone="ghost" onClick={() => { setAsking(false); setConfirm(""); }}>
              Keep my account
            </Button>
          </div>
          {confirm && confirm !== "DELETE" ? (
            <div className="mt-3">
              <Alert tone="warn">Type DELETE exactly to enable the button.</Alert>
            </div>
          ) : null}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setAsking(true)}
          className="w-full rounded-2xl border border-border bg-surface px-5 py-3.5 text-sm font-semibold text-[var(--danger)] transition-colors hover:bg-[var(--danger-soft)]"
        >
          Delete account
        </button>
      )}
    </div>
  );
}
