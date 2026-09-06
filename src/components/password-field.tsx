"use client";

import { useId, useState } from "react";
import { clsx } from "clsx";
import { PASSWORD_RULES, checkPassword } from "@/lib/password";

/**
 * A password box you can read.
 *
 * Hiding what you type is a defence against somebody standing behind you, and
 * nothing else, so it belongs under your control rather than enforced. The eye
 * toggles it, and the field says so out loud for a screen reader.
 *
 * The meter shows the same rules the server enforces, live, so a rejection is
 * never a surprise on submit.
 */
export function PasswordField({
  name = "password",
  label = "Password",
  autoComplete = "new-password",
  required,
  meter = true,
  context,
  hint,
}: {
  name?: string;
  label?: string;
  autoComplete?: string;
  required?: boolean;
  /** Off for login, where judging an existing password is pointless. */
  meter?: boolean;
  /** The person's own details, so their name cannot become their password. */
  context?: { email?: string; name?: string };
  hint?: string;
}) {
  const [value, setValue] = useState("");
  const [shown, setShown] = useState(false);
  const id = useId();
  const check = checkPassword(value, context ?? {});
  const touched = value.length > 0;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 flex items-center gap-1 text-sm font-medium">
        {label}
        {required ? (
          <span className="text-brand" aria-hidden>
            *
          </span>
        ) : null}
      </label>

      <div className="relative">
        <input
          id={id}
          name={name}
          type={shown ? "text" : "password"}
          required={required}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className={
            "h-11 w-full rounded-xl border border-border-strong bg-surface pl-4 pr-12 text-sm text-text " +
            "placeholder:text-faint transition-[border-color,box-shadow] duration-200 " +
            "focus:border-[var(--brand-deep)] focus:outline-none focus:shadow-[0_0_0_3px_var(--brand-soft)]"
          }
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-pressed={shown}
          aria-label={shown ? "Hide password" : "Show password"}
          title={shown ? "Hide password" : "Show password"}
          className="absolute right-1.5 top-1.5 flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-text"
        >
          <EyeIcon off={shown} />
        </button>
      </div>

      {hint && !touched ? <p className="mt-1 text-xs text-faint">{hint}</p> : null}

      {meter ? (
        <div className="mt-2.5">
          <div className="flex items-center gap-2">
            <div className="flex h-1.5 flex-1 gap-1" aria-hidden>
              {[1, 2, 3, 4].map((step) => (
                <span
                  key={step}
                  className={clsx(
                    "flex-1 rounded-full transition-colors duration-200",
                    check.score >= step ? SCORE_FILL[check.score] : "bg-[var(--border)]",
                  )}
                />
              ))}
            </div>
            <span
              className={clsx("w-16 text-right text-xs font-medium", touched ? SCORE_TEXT[check.score] : "text-faint")}
            >
              {touched ? check.label : ""}
            </span>
          </div>

          <ul className="mt-2 grid gap-1 sm:grid-cols-2">
            {PASSWORD_RULES.map((rule) => {
              const ok = check.passed[rule.id];
              return (
                <li
                  key={rule.id}
                  className={clsx("flex items-start gap-1.5 text-xs", ok ? "text-[var(--ok)]" : "text-faint")}
                >
                  <span aria-hidden className="mt-px">
                    {ok ? "✓" : "○"}
                  </span>
                  <span>{rule.label}</span>
                </li>
              );
            })}
          </ul>

          {/* Announced once, rather than on every keystroke. */}
          <p className="sr-only" role="status">
            {touched ? `Password strength: ${check.label}. ${check.problem ?? "Meets every rule."}` : ""}
          </p>
        </div>
      ) : null}
    </div>
  );
}

const SCORE_FILL = [
  "bg-[var(--border)]",
  "bg-[var(--danger)]",
  "bg-[var(--warn)]",
  "bg-[var(--brand)]",
  "bg-[var(--ok)]",
];

const SCORE_TEXT = [
  "text-faint",
  "text-[var(--danger)]",
  "text-[var(--warn)]",
  "text-brand",
  "text-[var(--ok)]",
];

function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="2.8" />
      {off ? <path d="m4 20 16-16" strokeLinecap="round" /> : null}
    </svg>
  );
}
