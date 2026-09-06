"use client";

import { useId, useState, type ReactNode } from "react";
import { clsx } from "clsx";

/**
 * The settings vocabulary, in the shape a phone app uses.
 *
 * A small capitalised label, then a card of rows, then a line of grey text
 * under it explaining what the rows just did. Every control is a real form
 * control with a name, so the whole card is one submit and the page works the
 * same whether or not the animations run.
 */

export function SettingsSection({
  label,
  footnote,
  children,
}: {
  label: string;
  footnote?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-[0.08em] text-faint">
        {label}
      </h2>
      {/*
        No overflow-hidden. It clipped every dropdown panel that reached past
        the bottom of the card, which is what made the job title list look
        truncated and broken.
      */}
      <div className="rounded-2xl border border-border bg-surface">
        <div className="divide-y divide-[var(--border)]">{children}</div>
      </div>
      {footnote ? <p className="mt-2 px-1 text-xs leading-relaxed text-faint">{footnote}</p> : null}
    </section>
  );
}

export function SettingsRow({
  label,
  description,
  control,
  children,
}: {
  label: ReactNode;
  description?: ReactNode;
  /** Sits on the right, for a switch or a short value. */
  control?: ReactNode;
  /** Sits underneath, for anything that needs the width. */
  children?: ReactNode;
}) {
  return (
    <div className="px-5 py-4">
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">{label}</p>
          {description ? <p className="mt-0.5 text-sm text-muted">{description}</p> : null}
        </div>
        {control ? <div className="shrink-0">{control}</div> : null}
      </div>
      {children ? <div className="mt-3">{children}</div> : null}
    </div>
  );
}

/** The pill switch. A checkbox underneath, so it submits like one. */
export function Toggle({
  name,
  defaultChecked,
  label,
  onChange,
}: {
  name: string;
  defaultChecked?: boolean;
  /** For a screen reader, since the switch itself is just a shape. */
  label: string;
  onChange?: (on: boolean) => void;
}) {
  const [on, setOn] = useState(!!defaultChecked);
  return (
    <label className="relative inline-flex cursor-pointer items-center">
      <input
        type="checkbox"
        name={name}
        checked={on}
        aria-label={label}
        onChange={(e) => {
          setOn(e.target.checked);
          onChange?.(e.target.checked);
        }}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={clsx(
          "flex h-7 w-12 items-center rounded-full p-0.5 transition-colors duration-200",
          "peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--brand)]",
          on ? "bg-accent" : "bg-[var(--border-strong)]",
        )}
      >
        <span
          className={clsx(
            "size-6 rounded-full bg-white shadow-sm transition-transform duration-200",
            on ? "translate-x-5" : "translate-x-0",
          )}
        />
      </span>
    </label>
  );
}

/** One choice out of a few, as a row of pills. Radios underneath. */
export function Segmented({
  name,
  options,
  defaultValue,
}: {
  name: string;
  options: { value: string; label: string }[];
  defaultValue: string;
}) {
  const [value, setValue] = useState(defaultValue);
  return (
    <div className="flex flex-wrap gap-1 rounded-full border border-border bg-surface-2 p-1">
      {options.map((o) => (
        <label
          key={o.value}
          className={clsx(
            "cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
            value === o.value ? "bg-surface text-accent shadow-sm" : "text-muted hover:text-text",
          )}
        >
          <input
            type="radio"
            name={name}
            value={o.value}
            checked={value === o.value}
            onChange={() => setValue(o.value)}
            className="sr-only"
          />
          {o.label}
        </label>
      ))}
    </div>
  );
}

/** Any number of choices, as pills. Checkboxes underneath. */
export function ChipToggles({
  name,
  options,
  defaultValues,
}: {
  name: string;
  options: { value: string; label: string }[];
  defaultValues: string[];
}) {
  const [values, setValues] = useState<string[]>(defaultValues);
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = values.includes(o.value);
        return (
          <label
            key={o.value}
            className={clsx(
              "cursor-pointer rounded-full border px-3.5 py-1.5 text-sm transition-colors",
              on
                ? "border-transparent bg-accent-soft font-semibold text-accent"
                : "border-border-strong text-muted hover:text-text",
            )}
          >
            <input
              type="checkbox"
              name={name}
              value={o.value}
              checked={on}
              onChange={(e) =>
                setValues((v) => (e.target.checked ? [...v, o.value] : v.filter((x) => x !== o.value)))
              }
              className="sr-only"
            />
            {o.label}
          </label>
        );
      })}
    </div>
  );
}

/**
 * A range with two ends, the way an app asks for one.
 *
 * Two stacked sliders rather than a custom drag surface: each thumb stays a
 * real range input, so it is keyboard reachable and announces its own value,
 * and neither can be pushed past the other.
 */
export function RangeField({
  minName,
  maxName,
  min,
  max,
  step,
  defaultMin,
  defaultMax,
  format,
  labels,
}: {
  minName: string;
  maxName: string;
  min: number;
  max: number;
  step: number;
  defaultMin: number;
  defaultMax: number;
  format: (value: number) => string;
  labels: { from: string; to: string };
}) {
  const [low, setLow] = useState(Math.max(min, Math.min(defaultMin, max)));
  const [high, setHigh] = useState(Math.max(min, Math.min(defaultMax, max)));
  const id = useId();

  const pct = (v: number) => ((v - min) / (max - min)) * 100;

  return (
    <div>
      <div className="mb-3 flex items-baseline justify-between">
        <span className="text-sm font-semibold tabular-nums">
          {format(low)} to {format(high)}
          {high >= max ? "+" : ""}
        </span>
      </div>

      <div className="relative h-6">
        <span className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[var(--border)]" />
        <span
          className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-accent"
          style={{ left: `${pct(low)}%`, right: `${100 - pct(high)}%` }}
        />
        <input
          id={`${id}-low`}
          type="range"
          name={minName}
          aria-label={labels.from}
          min={min}
          max={max}
          step={step}
          value={low}
          onChange={(e) => setLow(Math.min(Number(e.target.value), high))}
          className="range-thumb absolute inset-x-0 top-0 h-6 w-full"
        />
        <input
          id={`${id}-high`}
          type="range"
          name={maxName}
          aria-label={labels.to}
          min={min}
          max={max}
          step={step}
          value={high}
          onChange={(e) => setHigh(Math.max(Number(e.target.value), low))}
          className="range-thumb absolute inset-x-0 top-0 h-6 w-full"
        />
      </div>
    </div>
  );
}
