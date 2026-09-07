"use client";

import { useState, useTransition } from "react";
import { undoMySwipe } from "../actions";
import { Alert, Button } from "@/components/ui";

/**
 * Take back the last swipe when the deck has run out.
 *
 * The undo lives inside the deck, and the deck is not rendered at all once
 * there are no cards left. So swiping your last role removed the only way to
 * take that swipe back, which is exactly the moment you are most likely to
 * want it.
 */
export function UndoLast() {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="mt-4 flex flex-col items-center gap-3">
      {error ? <Alert tone="danger">{error}</Alert> : null}
      <Button
        tone="neutral"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const result = await undoMySwipe();
            setError(result.ok ? null : (result.reason ?? "Nothing to undo."));
          })
        }
      >
        {pending ? "Undoing…" : "↺ Undo my last swipe"}
      </Button>
    </div>
  );
}
