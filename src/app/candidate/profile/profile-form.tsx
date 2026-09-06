"use client";

import { useActionState } from "react";
import { saveProfile, type ActionState } from "../actions";
import Link from "next/link";
import { Alert, Button, Card, CardHeader, Field, Input, Select, Textarea } from "@/components/ui";
import { LocationInput } from "@/components/location-input";

const initial: ActionState = {};

export type ProfileFormValues = {
  fullName: string;
  headline: string;
  bio: string;
  location: string;
  seniority: string;
  linkedinUrl: string;
};

export function ProfileForm({ profile }: { profile: ProfileFormValues }) {
  const [state, action, pending] = useActionState(saveProfile, initial);

  /*
    Every field here is uncontrolled, and React does not re-apply defaultValue
    to a mounted input. So after a save the server sent the new values and the
    boxes kept the old ones, which made a saved change look like a failed one:
    pick Senior, save, watch it go back to Mid. It had saved every time.
    Keying the form on the values it was given remounts it when they change.
  */
  const key = JSON.stringify(profile);

  return (
    <Card>
      <CardHeader
        title="The basics"
        description="Who you are. What you are open to is in settings, because those two change at completely different speeds."
      />
      <form key={key} action={action} className="space-y-4 p-5">
        {state.error ? <Alert tone="danger">{state.error}</Alert> : null}
        {state.ok ? <Alert tone="ok">{state.ok}</Alert> : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" required>
            <Input name="fullName" defaultValue={profile.fullName} required />
          </Field>
          <Field label="Location" hint="City, country.">
            <LocationInput name="location" defaultValue={profile.location} />
          </Field>
        </div>

        <Field label="Headline" hint="One line. What you do, not what you want.">
          <Input
            name="headline"
            defaultValue={profile.headline}
            maxLength={120}
            placeholder="Senior Product Manager · fintech & payments"
          />
        </Field>

        <Field
          label="LinkedIn"
          hint="Optional. Hidden along with everything else while confidential mode is on."
        >
          <Input
            name="linkedinUrl"
            type="url"
            defaultValue={profile.linkedinUrl}
            placeholder="https://www.linkedin.com/in/you"
          />
        </Field>

        <Field label="About you" hint="A short paragraph beats a long one.">
          <Textarea name="bio" defaultValue={profile.bio} rows={5} maxLength={2000} />
        </Field>

        <Field label="Seniority" hint="Roughly where you are, not a job title.">
          <Select name="seniority" defaultValue={profile.seniority}>
            <option value="">Not stated</option>
            <option value="INTERN">Intern</option>
            <option value="JUNIOR">Junior</option>
            <option value="MID">Mid</option>
            <option value="SENIOR">Senior</option>
            <option value="LEAD">Lead</option>
            <option value="PRINCIPAL">Principal</option>
          </Select>
        </Field>

        <p className="rounded-xl bg-surface-2 px-4 py-3 text-sm text-muted">
          Looking for something specific? The job titles you want, salary, work style and whether you
          are visible at all live in{" "}
          <Link href="/candidate/settings" className="font-medium text-accent hover:underline">
            settings
          </Link>
          .
        </p>

        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save profile"}
        </Button>
      </form>
    </Card>
  );
}
