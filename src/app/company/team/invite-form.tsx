"use client";

import { useActionState } from "react";
import { inviteMember, type ActionState } from "../actions";
import { Alert, Button, Card, CardHeader, Field, Input, Select } from "@/components/ui";
import { ROLE_BLURBS } from "@/lib/permissions";

const initial: ActionState = {};

export function InviteForm({ seatsLeft }: { seatsLeft: number }) {
  const [state, action, pending] = useActionState(inviteMember, initial);

  return (
    <Card>
      <CardHeader
        title="Invite someone"
        description={
          seatsLeft > 0
            ? `${seatsLeft} seat${seatsLeft === 1 ? "" : "s"} available on your plan.`
            : "No seats left. Add one in billing first."
        }
      />
      <form action={action} className="grid gap-4 p-5 sm:grid-cols-[1fr_1fr_10rem_auto] sm:items-end">
        {state.error ? (
          <div className="sm:col-span-4">
            <Alert tone="danger">{state.error}</Alert>
          </div>
        ) : null}
        {state.ok ? (
          <div className="sm:col-span-4">
            <Alert tone="ok">{state.ok}</Alert>
          </div>
        ) : null}

        <Field label="Name">
          <Input name="name" placeholder="Sam Okafor" />
        </Field>
        <Field label="Work email" required>
          <Input name="email" type="email" required placeholder="sam@company.com" />
        </Field>
        <Field label="Role">
          <Select name="role" defaultValue="RECRUITER">
            <option value="ADMIN">Admin</option>
            <option value="RECRUITER">Recruiter</option>
            <option value="VIEWER">Viewer</option>
          </Select>
        </Field>
        <Button type="submit" disabled={pending || seatsLeft <= 0}>
          {pending ? "Inviting…" : "Invite"}
        </Button>

        <p className="text-xs text-faint sm:col-span-4">
          Admin: {ROLE_BLURBS.ADMIN} · Recruiter: {ROLE_BLURBS.RECRUITER} · Viewer: {ROLE_BLURBS.VIEWER}
        </p>
      </form>
    </Card>
  );
}
