"use client";

import { useActionState } from "react";
import { changePassword, type PasswordState } from "@/lib/account-actions";
import { PasswordField } from "@/components/password-field";
import { SettingsSection } from "@/components/settings-ui";
import { Alert, Button } from "@/components/ui";

const initial: PasswordState = {};

export function PasswordCard({ email, name }: { email: string; name: string }) {
  const [state, action, pending] = useActionState(changePassword, initial);

  return (
    <SettingsSection
      label="Account"
      footnote="We ask for the current password as well, because a logged in browser is not proof it is you sitting at it."
    >
      <div className="px-5 py-4">
        <p className="text-sm font-medium">Email</p>
        <p className="mt-0.5 text-sm text-muted">{email}</p>
      </div>

      <form action={action} className="space-y-4 px-5 py-4">
        <p className="text-sm font-medium">Change your password</p>

        {state.error ? <Alert tone="danger">{state.error}</Alert> : null}
        {state.ok ? <Alert tone="ok">{state.ok}</Alert> : null}

        {/* Remounted on success so the boxes empty themselves. */}
        <div key={state.ok ?? "form"} className="space-y-4">
          <PasswordField
            name="current"
            label="Current password"
            autoComplete="current-password"
            meter={false}
            required
          />
          <PasswordField name="next" label="New password" context={{ email, name }} required />
          <PasswordField
            name="confirm"
            label="New password again"
            autoComplete="new-password"
            meter={false}
            required
          />
        </div>

        <Button type="submit" disabled={pending}>
          {pending ? "Changing…" : "Change password"}
        </Button>
      </form>
    </SettingsSection>
  );
}
