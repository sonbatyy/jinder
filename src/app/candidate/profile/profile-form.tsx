"use client";

import { useActionState } from "react";
import { saveProfile, type ActionState } from "../actions";
import { Alert, Button, Card, CardHeader, Field, Input, Select, Textarea } from "@/components/ui";
import { TITLE_GROUPS, WORK_TYPES, WORK_TYPE_LABELS } from "@/lib/job-titles";
import { LocationInput } from "@/components/location-input";
import { CURRENCIES } from "@/lib/currencies";

const initial: ActionState = {};

export type ProfileFormValues = {
  fullName: string;
  headline: string;
  bio: string;
  location: string;
  availability: string;
  remotePref: string;
  seniority: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  desiredRoles: string[];
  roleLimit: number;
  boosted: boolean;
  workTypes: string[];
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

        <Field label="About you" hint="A short paragraph beats a long one.">
          <Textarea name="bio" defaultValue={profile.bio} rows={5} maxLength={2000} />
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

        <div className="grid gap-4 sm:grid-cols-[10rem_1fr_1fr]">
          <Field label="Currency">
            <Select name="salaryCurrency" defaultValue={profile.salaryCurrency}>
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} {c.symbol}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Salary from" hint="Annual gross. Never shown to recruiters as an exact figure.">
            <Input name="salaryMin" type="number" min={0} step={1000} defaultValue={profile.salaryMin ?? ""} />
          </Field>
          <Field label="Salary to">
            <Input name="salaryMax" type="number" min={0} step={1000} defaultValue={profile.salaryMax ?? ""} />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label={profile.roleLimit === 1 ? "The job you are looking for" : "Jobs you are looking for"}
            hint={
              profile.roleLimit === 1
                ? "One at a time on the free plan. Boost lets you search for up to five."
                : `Boost is on, so you can search for up to ${profile.roleLimit} at once.`
            }
          >
            <Select name="desiredRoles" defaultValue={profile.desiredRoles[0] ?? ""}>
              <option value="">Not decided yet</option>
              {TITLE_GROUPS.map((g) => (
                <optgroup key={g.group} label={g.group}>
                  {g.titles.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </optgroup>
              ))}
            </Select>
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
        </div>

        {profile.boosted && profile.roleLimit > 1 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: profile.roleLimit - 1 }).map((_, i) => (
              <Field
                key={i}
                label={`Also looking for ${i + 2}`}
                hint={i === 0 ? "Boost only. Leave blank if you do not want another." : undefined}
              >
                <Select name="desiredRoles" defaultValue={profile.desiredRoles[i + 1] ?? ""}>
                  <option value="">None</option>
                  {TITLE_GROUPS.map((g) => (
                    <optgroup key={g.group} label={g.group}>
                      {g.titles.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </Select>
              </Field>
            ))}
          </div>
        ) : null}

        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save profile"}
        </Button>
      </form>
    </Card>
  );
}
