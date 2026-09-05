"use client";

import { useActionState } from "react";
import { saveCompany, type ActionState } from "../actions";
import { Alert, Button, Card, CardHeader, Field, Input, Textarea } from "@/components/ui";

const initial: ActionState = {};

export function CompanyForm({
  company,
  readOnly,
}: {
  company: {
    name: string;
    website: string;
    logoUrl: string;
    industry: string;
    sizeLabel: string;
    description: string;
    culture: string;
    benefits: string[];
  };
  readOnly: boolean;
}) {
  const [state, action, pending] = useActionState(saveCompany, initial);

  return (
    <Card>
      <CardHeader title="Branding" description="Shown to candidates when they expand your role card." />
      <form action={action} className="space-y-4 p-5">
        {state.error ? <Alert tone="danger">{state.error}</Alert> : null}
        {state.ok ? <Alert tone="ok">{state.ok}</Alert> : null}

        <fieldset disabled={readOnly} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Company name" required>
              <Input name="name" defaultValue={company.name} required />
            </Field>
            <Field label="Website">
              <Input name="website" type="url" defaultValue={company.website} placeholder="https://…" />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Logo URL">
              <Input name="logoUrl" type="url" defaultValue={company.logoUrl} placeholder="https://…" />
            </Field>
            <Field label="Industry">
              <Input name="industry" defaultValue={company.industry} placeholder="Fintech" />
            </Field>
            <Field label="Size">
              <Input name="sizeLabel" defaultValue={company.sizeLabel} placeholder="120 people" />
            </Field>
          </div>

          <Field label="What you do" hint="Two or three sentences. Plain language beats buzzwords.">
            <Textarea name="description" defaultValue={company.description} rows={4} />
          </Field>

          <Field label="Culture" hint="How you actually work: hours, remote policy, how decisions get made.">
            <Textarea name="culture" defaultValue={company.culture} rows={4} />
          </Field>

          <Field label="Benefits" hint="Comma separated.">
            <Input
              name="benefits"
              defaultValue={company.benefits.join(", ")}
              placeholder="4-day week, Learning budget, Full remote"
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
