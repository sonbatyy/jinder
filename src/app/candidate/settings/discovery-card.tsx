"use client";

import { useActionState, useState, useTransition } from "react";
import { saveDiscovery, setHidden, type ActionState } from "../actions";
import { CURRENCIES, currencySymbol } from "@/lib/currencies";
import { TITLE_GROUPS, WORK_TYPES, WORK_TYPE_LABELS } from "@/lib/job-titles";
import { Alert, Button, Select } from "@/components/ui";
import { ChipToggles, RangeField, Segmented, SettingsRow, SettingsSection } from "@/components/settings-ui";

const initial: ActionState = {};

const SALARY_MAX = 250_000;
const SALARY_STEP = 5_000;

export type DiscoveryValues = {
  availability: string;
  remotePref: string;
  workTypes: string[];
  desiredRoles: string[];
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  roleLimit: number;
};

/**
 * Everything that decides who you are shown to, on one card you can take in
 * at a glance. The visibility switch is first because it overrides the rest:
 * with it off nothing below it matters, and the card says so rather than
 * leaving you to work it out.
 */
export function DiscoveryCard({ values }: { values: DiscoveryValues }) {
  const [state, action, pending] = useActionState(saveDiscovery, initial);
  const [unhiding, startUnhide] = useTransition();
  const visible = values.availability !== "NOT_LOOKING";
  const [openness] = useState(
    values.availability === "NOT_LOOKING" ? "OPEN" : values.availability,
  );
  const [currency, setCurrency] = useState(values.salaryCurrency);
  // Show the slots that are used, plus room for one more. Five empty dropdowns
  // is a wall, and most people only ever want the first.
  const [slots, setSlots] = useState(Math.max(1, values.desiredRoles.length));
  const [roles, setRoles] = useState<string[]>(() =>
    Array.from({ length: values.roleLimit }, (_, i) => values.desiredRoles[i] ?? ""),
  );

  return (
    <form action={action} className="space-y-6">
      {state.error ? <Alert tone="danger">{state.error}</Alert> : null}
      {state.ok ? <Alert tone="ok">{state.ok}</Alert> : null}

      {/*
        Only sent while the profile is visible. Hiding and coming back are their
        own buttons, so saving your preferences can never put you back in front
        of companies by accident.
      */}
      {visible ? <input type="hidden" name="availability" value={openness} /> : null}

      <SettingsSection
        label="Show me on jinder"
        footnote={
          visible
            ? "Roles that fit you can see your card and swipe on it. You can hide instead of leaving, from the bottom of this page."
            : "Nothing was deleted. Your profile, your matches and every conversation are exactly where you left them."
        }
      >
        {visible ? (
          <SettingsRow label="How keen are you?" description="Companies see this on your card.">
            <Segmented
              name="openness"
              defaultValue={openness}
              options={[
                { value: "ACTIVELY_LOOKING", label: "Actively looking" },
                { value: "OPEN", label: "Open to offers" },
              ]}
            />
          </SettingsRow>
        ) : (
          <SettingsRow
            label="Your profile is hidden"
            description="No company can find you, and nobody new can swipe on your card."
            control={
              <button
                type="button"
                disabled={unhiding}
                onClick={() => startUnhide(() => void setHidden(false))}
                className="rounded-full bg-brand px-4 py-2 text-sm font-semibold text-[var(--brand-text)] disabled:opacity-50"
              >
                {unhiding ? "Bringing you back…" : "Show me again"}
              </button>
            }
          />
        )}
      </SettingsSection>

      <SettingsSection
        label="What you are looking for"
        footnote={
          values.roleLimit === 1
            ? "One job title at a time on the free plan, because a focused search matches better than a scattergun. Boost widens it to five."
            : `Boost is on, so you can look for up to ${values.roleLimit} at once.`
        }
      >
        {/*
          Controlled, and each slot hides what the others already hold. Two
          slots pointing at the same title is not a wider search, it is one
          search with a wasted slot.
        */}
        {Array.from({ length: Math.min(slots, values.roleLimit) }).map((_, i) => (
          <SettingsRow
            key={i}
            label={i === 0 ? "The job you want" : `Also open to ${i + 1}`}
            description={i === 0 ? "Roles are matched against this title." : undefined}
          >
            <Select
              name="desiredRoles"
              value={roles[i] ?? ""}
              onChange={(e) => setRoles((r) => r.map((v, j) => (j === i ? e.target.value : v)))}
            >
              <option value="">{i === 0 ? "Not decided yet" : "None"}</option>
              {TITLE_GROUPS.map((g) => (
                <optgroup key={g.group} label={g.group}>
                  {g.titles
                    .filter((t) => t === roles[i] || !roles.includes(t))
                    .map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                </optgroup>
              ))}
            </Select>
          </SettingsRow>
        ))}

        {slots < values.roleLimit ? (
          <SettingsRow label="Another job title" description="Boost lets you look for several at once.">
            <button
              type="button"
              onClick={() => setSlots((n) => n + 1)}
              className="rounded-full border border-border-strong px-4 py-2 text-sm font-semibold transition-colors hover:bg-surface-2"
            >
              Add another
            </button>
          </SettingsRow>
        ) : null}

        <SettingsRow label="Kind of work" description="Tick everything you would take.">
          <ChipToggles
            name="workTypes"
            defaultValues={values.workTypes}
            options={WORK_TYPES.map((w) => ({ value: w, label: WORK_TYPE_LABELS[w] }))}
          />
        </SettingsRow>

        <SettingsRow label="Where you work" description="A remote role fits you whatever you pick.">
          <Segmented
            name="remotePref"
            defaultValue={values.remotePref}
            options={[
              { value: "ANY", label: "Any" },
              { value: "REMOTE", label: "Remote" },
              { value: "HYBRID", label: "Hybrid" },
              { value: "ONSITE", label: "On site" },
            ]}
          />
        </SettingsRow>
      </SettingsSection>

      <SettingsSection
        label="What you expect to be paid"
        footnote="Annual gross. Companies never see the exact figure, only whether their band overlaps yours. A band in a different currency is not compared at all, so pick the one you actually think in."
      >
        <SettingsRow
          label="Currency"
          control={
            <Select
              name="salaryCurrency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              wrapperClassName="w-32"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} {c.symbol}
                </option>
              ))}
            </Select>
          }
        />
        <SettingsRow label="Range">
          <RangeField
            minName="salaryMin"
            maxName="salaryMax"
            min={0}
            max={SALARY_MAX}
            step={SALARY_STEP}
            defaultMin={values.salaryMin ?? 30_000}
            defaultMax={values.salaryMax ?? 80_000}
            format={(v) => `${currencySymbol(currency)}${(v / 1000).toFixed(0)}k`}
            labels={{ from: "Lowest you would accept", to: "What you are aiming for" }}
          />
        </SettingsRow>
      </SettingsSection>

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Saving…" : "Save what I am looking for"}
      </Button>
    </form>
  );
}
