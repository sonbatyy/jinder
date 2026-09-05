"use client";

import { useTransition } from "react";
import { setConsent } from "@/lib/privacy-actions";
import { Badge, Card, CardHeader } from "@/components/ui";
import type { ConsentKind } from "@prisma/client";

export function ConsentPanel({
  consents,
}: {
  consents: { kind: ConsentKind; label: string; body: string; granted: boolean; locked: boolean }[];
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Card>
      <CardHeader
        title="Consent"
        description="Every change is timestamped and kept, so you can always see what you agreed to."
      />
      <ul className="divide-y divide-[var(--border)]">
        {consents.map((c) => (
          <li key={c.kind} className="flex items-start gap-4 px-5 py-4">
            <div className="min-w-0 flex-1">
              <p className="font-medium">{c.label}</p>
              <p className="mt-0.5 text-sm text-muted">{c.body}</p>
            </div>
            {c.locked ? (
              <Badge tone="ok">Required</Badge>
            ) : (
              <label className="flex shrink-0 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  defaultChecked={c.granted}
                  disabled={pending}
                  className="size-4 accent-[var(--brand)]"
                  onChange={(e) =>
                    startTransition(() => void setConsent(c.kind, e.currentTarget.checked))
                  }
                />
                <span className="text-muted">On</span>
              </label>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
