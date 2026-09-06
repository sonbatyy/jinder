"use client";

import { useState, useTransition } from "react";
import { motion } from "motion/react";
import { deleteMyAccount } from "@/lib/privacy-actions";
import { setHidden } from "@/app/candidate/actions";
import { logOut } from "@/app/(auth)/actions";
import { Alert, Button, Input } from "@/components/ui";

/**
 * The bottom of the settings page, in the order a phone app puts it: the
 * everyday action first, then the one you can undo, then the one you cannot.
 *
 * Deleting opens a panel that offers hiding first. Most people reaching for
 * delete want to stop being contacted, not to lose nine years of history and
 * every conversation they are in the middle of, and hiding does the first
 * without the second. Delete is still there, one line below, behind a typed
 * word. Offering the smaller action is not the same as hiding the bigger one.
 */
export function DangerZone({ hidden }: { hidden: boolean }) {
  const [asking, setAsking] = useState(false);
  const [confirm, setConfirm] = useState("");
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

      <button
        type="button"
        onClick={() => setAsking(true)}
        className="w-full rounded-2xl border border-border bg-surface px-5 py-3.5 text-sm font-semibold text-[var(--danger)] transition-colors hover:bg-[var(--danger-soft)]"
      >
        Delete account
      </button>

      {/*
        Nothing here fades. A stalled animation frame, which a backgrounded tab
        is enough to cause, would otherwise leave the panel invisible over a
        page you can no longer click. It slides, and sliding cannot hide it.
      */}
      {asking ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[rgb(51_43_47_/_0.45)] p-4 sm:items-center"
          onClick={() => {
            if (!pending) {
              setAsking(false);
              setConfirm("");
            }
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Before you delete your account"
            initial={{ y: 24 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-3xl bg-surface text-center shadow-[var(--shadow-pop)]"
          >
            <div className="px-7 pb-2 pt-8">
              <p
                aria-hidden
                className="mx-auto grid size-14 place-items-center rounded-full bg-accent-soft text-2xl text-accent"
              >
                ♥
              </p>
              <h2 className="mt-4 text-xl font-semibold tracking-tight">
                {hidden ? "Delete your account?" : "You can hide instead"}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {hidden
                  ? "You are already hidden, so nobody new can find you. Deleting is the permanent one: your profile is scrubbed and every conversation you are in loses your messages."
                  : "Hiding takes you out of every queue straight away. No company can find you, nobody new can swipe on your card, and your profile, your matches and your conversations all stay exactly as they are. You can come back whenever you like."}
              </p>
            </div>

            <div className="space-y-3 px-7 pb-5 pt-5">
              {!hidden ? (
                <Button
                  size="lg"
                  className="w-full"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      await setHidden(true);
                      setAsking(false);
                    })
                  }
                >
                  {pending ? "Hiding your profile…" : "Hide my profile"}
                </Button>
              ) : null}

              <Button
                tone="neutral"
                size="lg"
                className="w-full"
                disabled={pending}
                onClick={() => {
                  setAsking(false);
                  setConfirm("");
                }}
              >
                {hidden ? "Keep my account" : "Never mind, keep everything"}
              </Button>
            </div>

            <div className="border-t border-border bg-surface-2 px-7 py-5 text-left">
              <p className="text-sm font-semibold text-[var(--danger)]">
                Delete my account permanently
              </p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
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
                  {pending ? "Deleting…" : "Delete"}
                </Button>
              </div>
              {confirm && confirm !== "DELETE" ? (
                <div className="mt-3">
                  <Alert tone="warn">Type DELETE exactly to enable the button.</Alert>
                </div>
              ) : null}
            </div>
          </motion.div>
        </div>
      ) : null}
    </div>
  );
}
