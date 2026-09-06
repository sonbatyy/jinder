"use client";

import { useActionState, useState } from "react";
import { saveDiscovery, type ActionState } from "../actions";
import { CURRENCIES, currencySymbol } from "@/lib/currencies";
import { TITLE_GROUPS, WORK_TYPES, WORK_TYPE_LABELS } from "@/lib/job-titles";
import { Alert, Button, Select } from "@/components/ui";
import { ChipToggles, RangeField, Segmented, SettingsRow, SettingsSection, Toggle } from "@/components/settings-ui";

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
  const [visible, setVisible] = useState(values.availability !== "NOT_LOOKING");
  const [openness, setOpenness] = useState(
    values.availability === "NOT_LOOKING" ? "OPEN" : values.availability,
  );
  const [currency, setCurrency] = useState(values.salaryCurrency);
  // Show the slots that are used, plus room for one more. Five empty dropdowns
  // is a wall, and most people only ever want the first.
  const [slots, setSlots] = useState(Math.max(1, values.desiredRoles.length));

  return (
    <form action={action} className="space-y-6">
      {state.error ? <Alert tone="danger">{state.error}</Alert> : null}
      {state.ok ? <Alert tone="ok">{state.ok}</Alert> : null}

      {/* The one field the switch and the segmented control together produce. */}
      <input type="hidden" name="availability" value={visible ? openness : "NOT_LOOKING"} />

      <SettingsSection
        label="Show me on jinder"
        footnote={
          visible
            ? "While this is on, roles that fit you can see your card and swipe on it. Turning it off keeps your profile and your matches, it just stops new companies finding you."
            : "You are hidden. Nobody new can see your card, your existing conversations carry on as normal, and nothing is deleted."
        }
      >
        <SettingsRow
          label="Visible to companies"
          description={visible ? "Your card is in the queues you fit." : "Nobody new can find you."}
          control={
            <Toggle
              name="visible"
              label="Show me to companies"
              defaultChecked={visible}
              onChange={setVisible}
            />
          }
        />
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
        ) : null}
      </SettingsSection>

      <SettingsSection
        label="What you are looking for"
        footnote={
          values.roleLimit === 1
            ? "One job title at a time on the free plan, because a focused search matches better than a scattergun. Boost widens it to five."
            : `Boost is on, so you can look for up to ${values.roleLimit} at once.`
        }
      >
        {Array.from({ length: Math.min(slots, values.roleLimit) }).map((_, i) => (
          <SettingsRow
            key={i}
            label={i === 0 ? "The job you want" : `Also open to ${i + 1}`}
            description={i === 0 ? "Roles are matched against this title." : undefined}
          >
            <Select name="desiredRoles" defaultValue={values.desiredRoles[i] ?? ""}>
              <option value="">{i === 0 ? "Not decided yet" : "None"}</option>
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
              className="w-32"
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
