"use client";

import { useActionState } from "react";
import { sendContactMessage, type ContactState } from "./actions";
import { Alert, Button, Field, FormPanel, Input, Select, Textarea } from "@/components/ui";

const initial: ContactState = {};

export function ContactForm() {
  const [state, action, pending] = useActionState(sendContactMessage, initial);

  if (state.ok) {
    return (
      <div className="border-y border-border py-14 text-center">
        <p className="text-2xl text-accent" aria-hidden>
          ✓
        </p>
        <h3 className="mt-3 text-xl font-semibold tracking-tight">Message sent</h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">{state.ok}</p>
      </div>
    );
  }

  return (
    <FormPanel>
      <form action={action} className="space-y-5">
        {state.error ? <Alert tone="danger">{state.error}</Alert> : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Your name" required>
            <Input name="name" required autoComplete="name" placeholder="Amina Haddad" />
          </Field>
          <Field label="Email" required hint="Where we reply.">
            <Input name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Company" hint="Optional, only if you are hiring.">
            <Input name="company" autoComplete="organization" placeholder="Northwind" />
          </Field>
          <Field label="Topic" required>
            <Select name="topic" defaultValue="CANDIDATE_SUPPORT" required>
              <option value="CANDIDATE_SUPPORT">Candidate support</option>
              <option value="COMPANY_SALES">Companies and sales</option>
              <option value="BILLING">Billing</option>
              <option value="PRIVACY">Privacy and my data</option>
              <option value="BUG">Something is broken</option>
              <option value="OTHER">Something else</option>
            </Select>
          </Field>
        </div>

        <Field label="Your message" required hint="What happened, and what you expected instead.">
          <Textarea name="body" rows={8} required minLength={20} maxLength={4000} />
        </Field>

        {/* Honeypot, hidden from people and from screen readers. */}
        <div aria-hidden className="hidden">
          <label>
            Website
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Sending…" : "Send message"}
        </Button>
        <p className="text-xs text-faint">
          We use what you send here only to answer you. It is never added to a marketing list.
        </p>
      </form>
    </FormPanel>
  );
}
