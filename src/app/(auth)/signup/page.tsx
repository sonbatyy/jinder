"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import { signUpCandidate, signUpCompany, type FormState } from "../actions";
import { Alert, Button, Card, Field, Input } from "@/components/ui";
import { PasswordField } from "@/components/password-field";

const initial: FormState = {};

type Tab = "candidate" | "company";

export default function SignupPage() {
  const [tab, setTab] = useState<Tab>("candidate");
  const referralRef = useRef<HTMLInputElement>(null);

  // Prefill from /signup?ref=CODE without pulling in a Suspense boundary.
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("ref");
    if (code && referralRef.current) referralRef.current.value = code.toUpperCase();
  }, [tab]);

  // Mirrored only so the strength meter can refuse a password built out of the
  // person's own name or address. Nothing is sent from here.
  const [candidateName, setCandidateName] = useState("");
  const [candidateEmail, setCandidateEmail] = useState("");
  const [companyContact, setCompanyContact] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [companyEmail, setCompanyEmail] = useState("");

  const [candidateState, candidateAction, candidatePending] = useActionState(signUpCandidate, initial);
  const [companyState, companyAction, companyPending] = useActionState(signUpCompany, initial);

  return (
    <Card className="bg-surface-2 p-6 sm:p-8">
      <h1 className="text-xl font-semibold tracking-tight">Create your account</h1>
      <p className="mt-1 text-sm text-muted">
        {tab === "candidate"
          ? "One profile. Only the roles that actually fit you."
          : "One account per company, one role account per open position."}
      </p>

      <div
        role="tablist"
        aria-label="Account type"
        className="mt-5 grid grid-cols-2 gap-1 rounded-full border border-border bg-surface p-1"
      >
        {(["candidate", "company"] as const).map((value) => (
          <button
            key={value}
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={clsx(
              "rounded-full px-3 py-2 text-sm font-medium capitalize transition-colors",
              tab === value ? "bg-brand text-[var(--brand-text)]" : "text-muted hover:text-text",
            )}
          >
            {value === "candidate" ? "I'm looking" : "I'm hiring"}
          </button>
        ))}
      </div>

      {tab === "candidate" ? (
        <form action={candidateAction} className="mt-5 space-y-4">
          {candidateState.error ? <Alert tone="danger">{candidateState.error}</Alert> : null}
          <Field label="Full name" required>
            <Input
              name="fullName"
              required
              autoComplete="name"
              placeholder="Amina Haddad"
              onChange={(e) => setCandidateName(e.target.value)}
            />
          </Field>
          <Field label="Email" required>
            <Input
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              onChange={(e) => setCandidateEmail(e.target.value)}
            />
          </Field>
          <PasswordField
            required
            context={{ email: candidateEmail, name: candidateName }}
            hint="Long beats clever. A few unrelated words with a number and a symbol is plenty."
          />
          <Field label="Referral code" hint="Optional. You and your referrer both get a free month.">
            <Input ref={referralRef} name="referral" placeholder="ABCD1234" className="font-mono uppercase" />
          </Field>
          <ConsentCheckbox />
          <Button type="submit" size="lg" className="w-full" disabled={candidatePending}>
            {candidatePending ? "Creating account…" : "Create candidate account"}
          </Button>
        </form>
      ) : (
        <form action={companyAction} className="mt-5 space-y-4">
          {companyState.error ? <Alert tone="danger">{companyState.error}</Alert> : null}
          <Field label="Your name" required>
            <Input
              name="fullName"
              required
              autoComplete="name"
              placeholder="Jordan Reyes"
              onChange={(e) => setCompanyContact(e.target.value)}
            />
          </Field>
          <Field label="Company name" required>
            <Input
              name="companyName"
              required
              autoComplete="organization"
              placeholder="Northwind"
              onChange={(e) => setCompanyName(e.target.value)}
            />
          </Field>
          <Field label="Work email" required hint="We use the domain to verify your company later.">
            <Input
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@company.com"
              onChange={(e) => setCompanyEmail(e.target.value)}
            />
          </Field>
          <PasswordField
            required
            context={{ email: companyEmail, name: `${companyContact} ${companyName}` }}
            hint="Long beats clever. A few unrelated words with a number and a symbol is plenty."
          />
          <ConsentCheckbox />
          <Button type="submit" size="lg" className="w-full" disabled={companyPending}>
            {companyPending ? "Creating account…" : "Create company account"}
          </Button>
        </form>
      )}

      <p className="mt-5 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-accent hover:underline">
          Log in
        </Link>
      </p>
    </Card>
  );
}

function ConsentCheckbox() {
  return (
    <label className="flex gap-2.5 rounded-xl border border-border bg-surface p-3 text-xs leading-relaxed text-muted">
      <input type="checkbox" name="consent" required className="mt-0.5 size-4 shrink-0 accent-[var(--brand)]" />
      <span>
        I accept the terms and consent to jinder processing my data to produce matches. Ordering is
        assisted by AI and advisory only. A human always makes the final decision, and I can export or delete
        my data at any time.
      </span>
    </label>
  );
}
