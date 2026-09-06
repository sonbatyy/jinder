"use client";

import { useCallback, useState } from "react";
import { clsx } from "clsx";
import { Picker } from "@/components/dropdown";

/**
 * Pick several things, one at a time.
 *
 * Comma separated text boxes were doing this job, which meant typing a
 * separator by hand, guessing the spelling, and getting no warning when you
 * misspelled something the matching engine then failed to recognise. Here you
 * pick from the same dropdown as everywhere else, what you pick becomes a chip
 * you can remove, and it leaves the list so it cannot be picked twice.
 *
 * Each value posts as its own field, so the server reads a list rather than
 * splitting a string and hoping nobody typed a comma.
 */
export function MultiPicker({
  name,
  search,
  defaultValues = [],
  placeholder,
  required,
  /** Free text is allowed, for a language or skill the list has never heard of. */
  free = true,
  max,
}: {
  name: string;
  search: (query: string, limit?: number) => string[];
  defaultValues?: string[];
  placeholder?: string;
  required?: boolean;
  free?: boolean;
  max?: number;
}) {
  const [chosen, setChosen] = useState<string[]>(defaultValues);
  // Remounts the picker after each pick, so it empties itself and reopens clean.
  const [round, setRound] = useState(0);

  const full = max !== undefined && chosen.length >= max;

  const add = useCallback((value: string) => {
    const clean = value.trim();
    if (!clean) return;
    setChosen((current) => (current.includes(clean) ? current : [...current, clean]));
    setRound((n) => n + 1);
  }, []);

  return (
    <div className="space-y-2">
      {chosen.map((value) => (
        <input key={value} type="hidden" name={name} value={value} />
      ))}

      {chosen.length ? (
        <ul className="flex flex-wrap gap-1.5">
          {chosen.map((value) => (
            <li key={value}>
              <button
                type="button"
                onClick={() => setChosen((current) => current.filter((v) => v !== value))}
                aria-label={`Remove ${value}`}
                className={clsx(
                  "group inline-flex items-center gap-1.5 rounded-full bg-accent-soft py-1.5 pl-3 pr-2",
                  "text-sm font-medium text-accent transition-colors hover:bg-accent hover:text-white",
                )}
              >
                {value}
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  aria-hidden
                >
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {full ? null : (
        <Picker
          key={round}
          free={free}
          search={search}
          exclude={chosen}
          onChange={add}
          splitOn={undefined}
          placeholder={chosen.length ? "Add another" : placeholder}
          required={required && chosen.length === 0}
        />
      )}
    </div>
  );
}
