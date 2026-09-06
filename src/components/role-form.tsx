"use client";

import { useActionState } from "react";
import { SKILL_VOCABULARY } from "@/lib/cv/vocabulary";
import { TITLE_GROUPS, WORK_TYPES, WORK_TYPE_LABELS } from "@/lib/job-titles";
import { LocationInput } from "@/components/location-input";
import { CURRENCIES } from "@/lib/currencies";
import { Alert, Button, Card, CardHeader, Field, Input, Select, Textarea } from "@/components/ui";
import type { ActionState } from "@/app/company/actions";

export type RoleFormValues = {
  title: string;
  workType: string;
  description: string;
  seniority: string;
  remotePref: string;
  location: string;
  minYears: number;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  verticalId: string;
  languages: string[];
  mustHaves: string[];
  niceToHaves: string[];
  status: string;
};

export function RoleForm({
  action,
  values,
  verticals,
  submitLabel,
  openBlocked = false,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  values: RoleFormValues;
  verticals: { id: string; name: string }[];
  submitLabel: string;
  /** Every open slot on the plan is taken, so this role can only be a draft. */
  openBlocked?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <Card>
      <CardHeader
        title="Role requirements"
        description="These decide who lands in this role account's queue. Must-haves weigh double."
      />
      <form action={formAction} className="space-y-5 p-5">
        {state.error ? <Alert tone="danger">{state.error}</Alert> : null}
        {state.ok ? <Alert tone="ok">{state.ok}</Alert> : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Job title"
            required
            hint="Chosen from a fixed list so candidates asking for this title actually reach you."
          >
            <Select name="title" defaultValue={values.title} required>
              <option value="">Choose a title</option>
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
          <Field
            label="Status"
            hint={openBlocked ? "Every open slot on your plan is in use, so this can only be saved as a draft." : undefined}
          >
            <Select name="status" defaultValue={openBlocked ? "DRAFT" : values.status}>
              <option value="OPEN" disabled={openBlocked}>
                Open, receiving candidates
              </option>
              <option value="DRAFT">Draft, not live</option>
              <option value="PAUSED">Paused</option>
              <option value="CLOSED">Closed</option>
            </Select>
          </Field>
        </div>

        <Field label="What the job actually is" hint="Candidates read this on the swipe card.">
          <Textarea name="description" defaultValue={values.description} rows={5} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Seniority">
            <Select name="seniority" defaultValue={values.seniority}>
              <option value="INTERN">Intern</option>
              <option value="JUNIOR">Junior</option>
              <option value="MID">Mid</option>
              <option value="SENIOR">Senior</option>
              <option value="LEAD">Lead</option>
              <option value="PRINCIPAL">Principal</option>
            </Select>
          </Field>
          <Field label="Work type" required hint="Both sides filter on this.">
            <Select name="workType" defaultValue={values.workType} required>
              {WORK_TYPES.map((w) => (
                <option key={w} value={w}>
                  {WORK_TYPE_LABELS[w]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Work style">
            <Select name="remotePref" defaultValue={values.remotePref}>
              <option value="ANY">Any</option>
              <option value="REMOTE">Remote</option>
              <option value="HYBRID">Hybrid</option>
              <option value="ONSITE">On-site</option>
            </Select>
          </Field>
          <Field label="Vertical" hint="Segments the pool.">
            <Select name="verticalId" defaultValue={values.verticalId}>
              <option value="">None</option>
              {verticals.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Location">
            <LocationInput name="location" defaultValue={values.location} />
          </Field>
          <Field label="Minimum years">
            <Input name="minYears" type="number" min={0} max={40} defaultValue={values.minYears} />
          </Field>
          <Field label="Languages" hint="Comma separated.">
            <Input name="languages" defaultValue={values.languages.join(", ")} placeholder="English, French" />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-[10rem_1fr_1fr]">
          <Field label="Currency">
            <Select name="salaryCurrency" defaultValue={values.salaryCurrency}>
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} {c.symbol}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Salary from">
            <Input name="salaryMin" type="number" min={0} step={1000} defaultValue={values.salaryMin ?? ""} />
          </Field>
          <Field label="Salary to" hint="A stated band gets you meaningfully better matches.">
            <Input name="salaryMax" type="number" min={0} step={1000} defaultValue={values.salaryMax ?? ""} />
          </Field>
        </div>

        <Field
          label="Must have skills"
          required
          hint="Comma separated. A candidate missing one of these is flagged and kept out of the default queue, never rejected automatically."
        >
          <Input
            name="mustHaves"
            list="skill-vocabulary"
            required
            defaultValue={values.mustHaves.join(", ")}
            placeholder="ServiceNow, JavaScript"
          />
        </Field>

        <Field label="Nice-to-have skills" hint="Comma separated. These lift the score without gating.">
          <Input
            name="niceToHaves"
            list="skill-vocabulary"
            defaultValue={values.niceToHaves.join(", ")}
            placeholder="ITIL, REST APIs"
          />
        </Field>

        <datalist id="skill-vocabulary">
          {SKILL_VOCABULARY.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>

        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </Button>
      </form>
    </Card>
  );
}
