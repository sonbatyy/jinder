"use client";

import { useActionState } from "react";
import { saveCompany, uploadCompanyLogo, type ActionState } from "../actions";
import { Alert, Button, Card, CardHeader, Field, Input, Textarea } from "@/components/ui";
import { MultiPicker } from "@/components/multi-picker";
import { searchBenefits } from "@/lib/benefits";

const initial: ActionState = {};

export function CompanyForm({
  company,
  readOnly,
}: {
  company: {
    id: string;
    name: string;
    website: string;
    hasLogo: boolean;
    industry: string;
    sizeLabel: string;
    description: string;
    culture: string;
    benefits: string[];
  };
  readOnly: boolean;
}) {
  const [state, action, pending] = useActionState(saveCompany, initial);
  const [logoState, logoAction, logoPending] = useActionState(uploadCompanyLogo, initial);

  return (
    <Card>
      <CardHeader
        title="Branding"
        description="Shown to candidates on every job card you run, so it is worth filling in properly."
      />

      {/* Upload it, rather than hunting for a URL of your own logo. */}
      <form action={logoAction} className="flex flex-wrap items-center gap-4 border-b border-border p-5">
        <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-surface-2 text-lg font-semibold text-muted">
          {company.hasLogo ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={`/api/company-logo/${company.id}`}
              alt=""
              className="size-full object-contain"
            />
          ) : (
            company.name.slice(0, 2).toUpperCase()
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">Company logo</p>
          <p className="mt-0.5 text-sm text-muted">JPEG, PNG, WebP or SVG, up to 2 MB.</p>
          {logoState.error ? (
            <p className="mt-1 text-sm text-[var(--danger)]">{logoState.error}</p>
          ) : null}
          {logoState.ok ? <p className="mt-1 text-sm text-[var(--ok)]">{logoState.ok}</p> : null}
        </div>
        <input
          type="file"
          name="logo"
          accept="image/jpeg,image/png,image/webp,image/svg+xml"
          disabled={readOnly}
          className="max-w-56 rounded-xl border border-border bg-surface px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-surface-2 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-text"
        />
        <Button type="submit" tone="neutral" size="sm" disabled={readOnly || logoPending}>
          {logoPending ? "Uploading…" : company.hasLogo ? "Replace" : "Upload"}
        </Button>
      </form>
      <form action={action} className="space-y-4 p-5">
        {state.error ? <Alert tone="danger">{state.error}</Alert> : null}
        {state.ok ? <Alert tone="ok">{state.ok}</Alert> : null}

        <fieldset disabled={readOnly} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Company name" required>
              <Input name="name" defaultValue={company.name} required />
            </Field>
            <Field label="Website" required>
              <Input
                name="website"
                type="url"
                defaultValue={company.website}
                placeholder="https://…"
                required
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Industry" required>
              <Input name="industry" defaultValue={company.industry} placeholder="Fintech" required />
            </Field>
            <Field label="Size" required>
              <Input name="sizeLabel" defaultValue={company.sizeLabel} placeholder="120 people" required />
            </Field>
          </div>

          <Field
            label="What you do"
            required
            hint="At least a couple of sentences. Candidates read this before they swipe."
          >
            <Textarea name="description" defaultValue={company.description} rows={4} required />
          </Field>

          <Field label="Culture" hint="How you actually work: hours, remote policy, how decisions get made.">
            <Textarea name="culture" defaultValue={company.culture} rows={4} />
          </Field>

          <Field label="Benefits" hint="One at a time. They appear as chips on your job cards.">
            <MultiPicker
              name="benefits"
              search={searchBenefits}
              defaultValues={company.benefits}
              placeholder="Four day week"
            />
          </Field>

          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save company profile"}
          </Button>
        </fieldset>
      </form>
    </Card>
  );
}
