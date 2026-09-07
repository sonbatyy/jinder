"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { clsx } from "clsx";
import { signUpCandidate, signUpCompany, type FormState } from "../actions";
import { Alert, Button, Card, Field, Input } from "@/components/ui";
import { PasswordField } from "@/components/password-field";

const initial: FormState = {};

type Tab = "candidate" | "company";

export default function SignupPage() {
  const [tab, setTab] = useState<Tab>("candidate");

  /*
    Every field is controlled.

    They used to be half and half: a value on the username and nothing on the
    others, even though all of them already had an onChange feeding the
    password meter. React reconciles the two forms position by position when
    the tab flips, so the candidate username lined up against the company name
    and one controlled input turned into an uncontrolled one, which is what the
    console was complaining about. Controlled throughout, and a key on each
    form so the switch remounts rather than reuses, settles both.
  */
  const [candidateName, setCandidateName] = useState("");
  const [candidateUser, setCandidateUser] = useState("");
  const [candidateEmail, setCandidateEmail] = useState("");
  const [referral, setReferral] = useState("");

  const [companyContact, setCompanyContact] = useState("");
  const [companyUser, setCompanyUser] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [companyEmail, setCompanyEmail] = useState("");

  const handle = (v: string) => v.toLowerCase().replace(/[^a-z0-9._-]/g, "");

  /*
    Prefill from /signup?ref=CODE after mount rather than during render. The
    server has no address bar, so reading it while rendering would hand React
    a different first render than the HTML it is hydrating.
  */
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("ref");
    if (code) setReferral(code.toUpperCase());
  }, []);

  const [candidateState, candidateAction, candidatePending] = useActionState(signUpCandidate, initial);
  const [companyState, companyAction, companyPending] = useActionState(signUpCompany, initial);

  return (
    <Card className="overflow-hidden p-0 lg:grid lg:grid-cols-[22rem_1fr]">
      {/* Side by side on a desktop: the pitch on the left, the form on the right. */}
      <aside className="hidden flex-col justify-between bg-accent p-8 text-white lg:flex">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-white/70">
            {tab === "candidate" ? "For candidates" : "For companies"}
          </p>
          <h2 className="mt-2 text-3xl font-semibold leading-tight tracking-tight">
            {tab === "candidate"
              ? "Write it once. Never fill in another application form."
              : "One job, one queue. They never mix."}
          </h2>
          <ul className="mt-6 space-y-3 text-sm leading-relaxed text-white/85">
            {(tab === "candidate"
              ? [
                  "Nobody applies. A company has to swipe back.",
                  "Every score is broken down, so you can see what it was built from.",
                  "Look while employed. Your name stays off your card until you match.",
                ]
              : [
                  "People who clear your bar, ranked, with the reasoning shown.",
                  "Free while you run one job, and it never expires.",
                  "No cold outreach. A chat opens only when both sides said yes.",
                ]
            ).map((line) => (
              <li key={line} className="flex gap-2.5">
                <span aria-hidden className="mt-px">
                  ✓
                </span>
                {line}
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-8 text-sm text-white/60">Free to join. No card, either side.</p>
      </aside>

      <div className="p-6 sm:p-8">
      <h1 className="text-xl font-semibold tracking-tight">Create your account</h1>
      <p className="mt-1 text-sm text-muted">
        {tab === "candidate"
          ? "One profile. Only the roles that actually fit you."
          : "One account per company, one role account per open position."}
      </p>

      <div
        role="tablist"
        aria-label="Account type"
        className="mt-5 grid grid-cols-2 gap-1 rounded-full border border-border bg-surface-2 p-1"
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
        <form key="candidate" action={candidateAction} className="mt-5 grid gap-4 sm:grid-cols-2">
          {candidateState.error ? <Alert tone="danger">{candidateState.error}</Alert> : null}
          <Field label="Full name" required>
            <Input
              name="fullName"
              required
              autoComplete="name"
              placeholder="Amina Haddad"
              value={candidateName}
              onChange={(e) => setCandidateName(e.target.value)}
            />
          </Field>
          <Field label="Username" required hint="How you log in and how you are addressed.">
            <Input
              name="username"
              required
              autoComplete="username"
              placeholder="amina"
              value={candidateUser}
              onChange={(e) => setCandidateUser(handle(e.target.value))}
            />
          </Field>
          <Field label="Email" required>
            <Input
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={candidateEmail}
              onChange={(e) => setCandidateEmail(e.target.value)}
            />
          </Field>
          <div className="sm:col-span-2">
          <PasswordField
            required
            context={{ email: candidateEmail, name: candidateName }}
            hint="Long beats clever. A few unrelated words with a number and a symbol is plenty."
          />
          </div>
          <Field label="Referral code" hint="Optional. You and your referrer both get a free month.">
            <Input
              name="referral"
              placeholder="ABCD1234"
              className="font-mono uppercase"
              value={referral}
              onChange={(e) => setReferral(e.target.value.toUpperCase())}
            />
          </Field>
          <div className="sm:col-span-2">
            <ConsentCheckbox />
          </div>
          <Button type="submit" size="lg" className="w-full sm:col-span-2" disabled={candidatePending}>
            {candidatePending ? "Creating account…" : "Create candidate account"}
          </Button>
        </form>
      ) : (
        <form key="company" action={companyAction} className="mt-5 grid gap-4 sm:grid-cols-2">
          {companyState.error ? <Alert tone="danger">{companyState.error}</Alert> : null}
          <Field label="Your name" required>
            <Input
              name="fullName"
              required
              autoComplete="name"
              placeholder="Jordan Reyes"
              value={companyContact}
              onChange={(e) => setCompanyContact(e.target.value)}
            />
          </Field>
          <Field label="Company name" required>
            <Input
              name="companyName"
              required
              autoComplete="organization"
              placeholder="Northwind"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
            />
          </Field>
          <Field label="Username" required hint="How you log in and how you are addressed.">
            <Input
              name="username"
              required
              autoComplete="username"
              placeholder="jordan"
              value={companyUser}
              onChange={(e) => setCompanyUser(handle(e.target.value))}
            />
          </Field>
          <Field label="Work email" required hint="We use the domain to verify your company later.">
            <Input
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@company.com"
              value={companyEmail}
              onChange={(e) => setCompanyEmail(e.target.value)}
            />
          </Field>
          <div className="sm:col-span-2">
            <PasswordField
              required
              context={{ email: companyEmail, name: `${companyContact} ${companyName}` }}
              hint="Long beats clever. A few unrelated words with a number and a symbol is plenty."
            />
          </div>
          <div className="sm:col-span-2">
            <ConsentCheckbox />
          </div>
          <Button type="submit" size="lg" className="w-full sm:col-span-2" disabled={companyPending}>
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
      </div>
    </Card>
  );
}

function ConsentCheckbox() {
  return (
    <label className="flex gap-2.5 rounded-xl border border-border bg-surface p-3 text-xs leading-relaxed text-muted">
      <input type="checkbox" name="consent" required className="mt-0.5 size-4 shrink-0 accent-[var(--brand)]" />
      <span>
        I accept the terms and consent to RCRUT processing my data to produce matches. Ordering is
        assisted by AI and advisory only. A human always makes the final decision, and I can export or delete
        my data at any time.
      </span>
    </label>
  );
}
