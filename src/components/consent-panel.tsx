"use client";

import { useTransition } from "react";
import { setConsent } from "@/lib/privacy-actions";
import { SettingsRow, SettingsSection, Toggle } from "@/components/settings-ui";
import { Badge } from "@/components/ui";
import type { ConsentKind } from "@prisma/client";

export function ConsentPanel({
  consents,
}: {
  consents: { kind: ConsentKind; label: string; body: string; granted: boolean; locked: boolean }[];
}) {
  const [pending, startTransition] = useTransition();

  return (
    <SettingsSection
      label="Consent"
      footnote="Every change is timestamped and kept, so you can always see exactly what you agreed to and when."
    >
      {consents.map((c) => (
        <SettingsRow
          key={c.kind}
          label={c.label}
          description={c.body}
          control={
            c.locked ? (
              <Badge tone="ok">Required</Badge>
            ) : (
              <span className={pending ? "opacity-50" : undefined}>
                <Toggle
                  name={`consent-${c.kind}`}
                  label={c.label}
                  defaultChecked={c.granted}
                  onChange={(on) => startTransition(() => void setConsent(c.kind, on))}
                />
              </span>
            )
          }
        />
      ))}
    </SettingsSection>
  );
}
