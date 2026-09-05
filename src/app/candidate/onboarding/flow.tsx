"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { clsx } from "clsx";
import { applyCv, parseCv } from "../actions";
import { Alert, Badge, Button, Card, CardHeader, Field, Textarea } from "@/components/ui";
import type { ParsedCv } from "@/lib/cv/types";

type Step = "import" | "review" | "done";

export function OnboardingFlow({ parserName }: { parserName: string }) {
  const [step, setStep] = useState<Step>("import");
  const [cv, setCv] = useState<ParsedCv | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const onParse = (formData: FormData) => {
    setError(null);
    startTransition(async () => {
      const result = await parseCv(null, formData);
      if (result.error) setError(result.error);
      else if (result.cv) {
        setCv(result.cv);
        setStep("review");
      }
    });
  };

  const onApply = () => {
    if (!cv) return;
    startTransition(async () => {
      const result = await applyCv(cv);
      setScore(result.score);
      setStep("done");
      router.refresh();
    });
  };

  return (
    <div className="space-y-5">
      <Steps step={step} />

      {error ? <Alert tone="danger">{error}</Alert> : null}

      {step === "import" ? (
        <Card>
          <CardHeader
            title="Import your CV"
            description={`Upload a .txt or .md file, or paste the text. Parsed by the ${parserName} parser. You review everything before it is saved.`}
          />
          <form action={onParse} className="space-y-4 p-5">
            <Field label="Upload a file" hint="Plain text or Markdown, up to 2 MB.">
              <input
                type="file"
                name="cv"
                accept=".txt,.md,text/plain,text/markdown"
                className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-surface-2 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-text"
              />
            </Field>
            <div className="flex items-center gap-3 text-xs text-faint">
              <span className="h-px flex-1 bg-border" />
              or paste
              <span className="h-px flex-1 bg-border" />
            </div>
            <Field label="Paste your CV">
              <Textarea
                name="text"
                rows={10}
                placeholder={"Amina Haddad\nSenior Product Manager\nParis, France\namina@example.com\n\nSummary\n…\n\nExperience\nSenior Product Manager, Northwind, 2021 to present\nLed the payments roadmap…\n\nSkills\nProduct Management, SQL, A/B Testing, Figma\n\nEducation\nMSc Computer Science, EPITA, 2016 2019"}
              />
            </Field>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={pending}>
                {pending ? "Reading your CV…" : "Parse CV"}
              </Button>
              <Button
                type="button"
                tone="ghost"
                onClick={() => router.push("/candidate/profile")}
                disabled={pending}
              >
                Skip, I'll fill it in myself
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {step === "review" && cv ? (
        <Card>
          <CardHeader
            title="Check what we found"
            description="Nothing is saved yet. Anything wrong here you can fix on your profile in a moment."
          />
          <div className="space-y-5 p-5">
            <Summary cv={cv} />
            <div className="flex flex-wrap gap-3">
              <Button onClick={onApply} disabled={pending}>
                {pending ? "Saving…" : "Looks right, save to my profile"}
              </Button>
              <Button tone="neutral" onClick={() => setStep("import")} disabled={pending}>
                Try another CV
              </Button>
            </div>
          </div>
        </Card>
      ) : null}

      {step === "done" ? (
        <Card>
          <CardHeader title="Profile started" description="Now let's get it match-ready." />
          <div className="space-y-4 p-5">
            <Alert tone="ok">
              Your profile is {score ?? 0}% complete. You need 50% before you can express interest in a
              role. The profile editor shows exactly what is missing.
            </Alert>
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => router.push("/candidate/profile")}>Finish my profile</Button>
              <Button tone="neutral" onClick={() => router.push("/candidate/discover")}>
                Look at roles first
              </Button>
            </div>
          </div>
        </Card>
      ) : null}
    </div>
  );
}

function Steps({ step }: { step: Step }) {
  const steps: { key: Step; label: string }[] = [
    { key: "import", label: "Import" },
    { key: "review", label: "Review" },
    { key: "done", label: "Finish" },
  ];
  const activeIndex = steps.findIndex((s) => s.key === step);
  return (
    <ol className="flex items-center gap-2 text-sm">
      {steps.map((s, i) => (
        <li key={s.key} className="flex items-center gap-2">
          <span
            className={clsx(
              "flex size-6 items-center justify-center rounded-full text-xs font-semibold",
              i < activeIndex
                ? "bg-[var(--ok-soft)] text-[var(--ok)]"
                : i === activeIndex
                  ? "bg-brand text-[var(--brand-text)]"
                  : "bg-surface-2 text-faint",
            )}
          >
            {i < activeIndex ? "✓" : i + 1}
          </span>
          <span className={i === activeIndex ? "font-medium" : "text-faint"}>{s.label}</span>
          {i < steps.length - 1 ? <span className="mx-1 h-px w-6 bg-border" aria-hidden /> : null}
        </li>
      ))}
    </ol>
  );
}

function Summary({ cv }: { cv: ParsedCv }) {
  const rows: { label: string; value: React.ReactNode }[] = [
    { label: "Name", value: cv.fullName ?? <Missing /> },
    { label: "Headline", value: cv.headline ?? <Missing /> },
    { label: "Location", value: cv.location ?? <Missing /> },
    {
      label: "Skills",
      value: cv.skills.length ? (
        <span className="flex flex-wrap gap-1">
          {cv.skills.map((s) => (
            <Badge key={s} tone="accent">{s}</Badge>
          ))}
        </span>
      ) : (
        <Missing />
      ),
    },
    {
      label: "Experience",
      value: cv.experiences.length ? (
        <ul className="space-y-1">
          {cv.experiences.map((e, i) => (
            <li key={i}>
              <span className="font-medium">{e.title}</span>
              {e.company ? ` · ${e.company}` : ""}
              <span className="text-faint">
                {e.startDate ? ` (${e.startDate.slice(0, 4)} to ${e.current ? "now" : (e.endDate?.slice(0, 4) ?? "?")})` : ""}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <Missing />
      ),
    },
    {
      label: "Education",
      value: cv.educations.length ? (
        <ul className="space-y-1">
          {cv.educations.map((e, i) => (
            <li key={i}>
              {e.degree} {e.school ? `· ${e.school}` : ""} {e.endYear ? <span className="text-faint">({e.endYear})</span> : null}
            </li>
          ))}
        </ul>
      ) : (
        <Missing />
      ),
    },
    { label: "Languages", value: cv.languages.join(", ") || <Missing /> },
    { label: "Certifications", value: cv.certifications.join(", ") || <Missing /> },
    {
      label: "Links",
      value: cv.links.length ? cv.links.map((l) => l.label).join(", ") : <Missing />,
    },
  ];

  return (
    <dl className="divide-y divide-[var(--border)] rounded-xl border border-border">
      {rows.map((r) => (
        <div key={r.label} className="grid gap-1 px-4 py-3 sm:grid-cols-[9rem_1fr] sm:gap-4">
          <dt className="text-sm font-medium text-muted">{r.label}</dt>
          <dd className="text-sm">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Missing() {
  return <span className="text-faint">Not found, add it manually</span>;
}
