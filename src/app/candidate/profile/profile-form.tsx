"use client";

import { useActionState } from "react";
import { saveProfile, type ActionState } from "../actions";
import { Alert, Button, Card, CardHeader, Field, Input, Select, Textarea } from "@/components/ui";
import { TITLE_GROUPS, WORK_TYPES, WORK_TYPE_LABELS } from "@/lib/job-titles";

const initial: ActionState = {};

export type ProfileFormValues = {
  fullName: string;
  headline: string;
  bio: string;
  location: string;
  photoUrl: string;
  availability: string;
  remotePref: string;
  seniority: string;
  salaryMin: number | null;
  salaryMax: number | null;
  desiredRoles: string[];
  workTypes: string[];
  industries: string[];
};

export function ProfileForm({ profile }: { profile: ProfileFormValues }) {
  const [state, action, pending] = useActionState(saveProfile, initial);

  return (
    <Card>
      <CardHeader title="The basics" description="Shown on your card the moment a recruiter sees you." />
      <form action={action} className="space-y-4 p-5">
        {state.error ? <Alert tone="danger">{state.error}</Alert> : null}
        {state.ok ? <Alert tone="ok">{state.ok}</Alert> : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" required>
            <Input name="fullName" defaultValue={profile.fullName} required />
          </Field>
          <Field label="Location" hint="City, country.">
            <Input name="location" defaultValue={profile.location} placeholder="Paris, France" />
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

        <Field label="About you" hint="A short paragraph beats a long one.">
          <Textarea name="bio" defaultValue={profile.bio} rows={5} maxLength={2000} />
        </Field>

        <Field label="Photo URL" hint="Optional. Hidden while confidential mode is on.">
          <Input name="photoUrl" type="url" defaultValue={profile.photoUrl} placeholder="https://…" />
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Status">
            <Select name="availability" defaultValue={profile.availability}>
              <option value="ACTIVELY_LOOKING">Actively looking</option>
              <option value="OPEN">Open to offers</option>
              <option value="NOT_LOOKING">Not looking</option>
            </Select>
          </Field>
          <Field label="Work style">
            <Select name="remotePref" defaultValue={profile.remotePref}>
              <option value="ANY">Any</option>
              <option value="REMOTE">Remote</option>
              <option value="HYBRID">Hybrid</option>
              <option value="ONSITE">On-site</option>
            </Select>
          </Field>
          <Field label="Seniority">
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
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Salary from" hint="Annual gross. Never shown to recruiters as an exact figure.">
            <Input name="salaryMin" type="number" min={0} step={1000} defaultValue={profile.salaryMin ?? ""} />
          </Field>
          <Field label="Salary to">
            <Input name="salaryMax" type="number" min={0} step={1000} defaultValue={profile.salaryMax ?? ""} />
          </Field>
        </div>

        <Field
          label="Roles you want"
          hint="Pick from the list so companies hiring for these titles reach you. Hold cmd or ctrl to choose several."
        >
          <select
            name="desiredRoles"
            multiple
            size={8}
            defaultValue={profile.desiredRoles}
            className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-sm"
          >
            {TITLE_GROUPS.map((g) => (
              <optgroup key={g.group} label={g.group}>
                {g.titles.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </Field>

        <Field label="What kind of work" hint="Tick everything you would consider.">
          <div className="flex flex-wrap gap-x-5 gap-y-2 rounded-xl border border-border-strong bg-surface px-4 py-3">
            {WORK_TYPES.map((w) => (
              <label key={w} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  name="workTypes"
                  value={w}
                  defaultChecked={profile.workTypes.includes(w)}
                  className="size-4 accent-[var(--brand)]"
                />
                {WORK_TYPE_LABELS[w]}
              </label>
            ))}
          </div>
        </Field>

        <Field label="Industries" hint="Comma separated. Leave blank for no preference.">
          <Input name="industries" defaultValue={profile.industries.join(", ")} placeholder="Fintech, SaaS" />
        </Field>

        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save profile"}
        </Button>
      </form>
    </Card>
  );
}
