"use client";

import { useRouter } from "next/navigation";
import { clsx } from "clsx";
import { SKILL_VOCABULARY } from "@/lib/cv/vocabulary";
import { JOB_TITLES, WORK_TYPES, WORK_TYPE_LABELS } from "@/lib/job-titles";
import { SORT_MODES, type SortMode } from "@/lib/matching/ranking";
import { Button, Card, Field, Input, Select } from "@/components/ui";
import { LocationInput } from "@/components/location-input";

/**
 * One control bar for both modes.
 *
 * The role picker is first, because choosing a role is what turns the pool
 * into a ranked queue. When a role is chosen the ordering controls appear and
 * the pool filters step aside, since the role's own requirements are doing
 * the filtering at that point.
 */
export function BrowseFilters({
  initial,
  roles,
  selectedRole,
  sort,
  fullPool,
  includeReviewed,
  hiddenCount = 0,
}: {
  initial: Record<string, string | undefined>;
  roles: { id: string; title: string; status: string }[];
  selectedRole: string | null;
  sort?: SortMode;
  fullPool?: boolean;
  includeReviewed?: boolean;
  hiddenCount?: number;
}) {
  const router = useRouter();

  const go = (patch: Record<string, string | null>) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(initial)) if (v) params.set(k, v);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) params.delete(k);
      else params.set(k, v);
    }
    router.push(`/company/browse?${params.toString()}`);
  };

  const onSubmit = (formData: FormData) => {
    const params = new URLSearchParams();
    if (selectedRole) params.set("role", selectedRole);
    for (const [key, value] of formData.entries()) {
      const v = String(value).trim();
      if (v) params.set(key, v);
    }
    router.push(`/company/browse?${params.toString()}`);
  };

  return (
    <Card className="overflow-hidden">
      {/* the switch between the whole pool and one role's queue */}
      <div className="flex flex-wrap items-center gap-3 border-b border-border bg-surface-2 px-5 py-4">
        <label className="text-sm font-medium" htmlFor="role-select">
          Looking for
        </label>
        <select
          id="role-select"
          value={selectedRole ?? ""}
          onChange={(e) => go({ role: e.target.value || null, sort: null, pool: null })}
          className="h-10 min-w-56 rounded-xl border border-border-strong bg-surface px-3 text-sm"
        >
          <option value="">Everyone in the pool</option>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.title}
              {r.status !== "OPEN" ? ` (${r.status.toLowerCase()})` : ""}
            </option>
          ))}
        </select>
        {selectedRole ? (
          <span className="text-sm text-muted">
            Ranked against this role, with scores and swipe actions.
          </span>
        ) : (
          <span className="text-sm text-muted">
            Pick a role to rank the pool against it and start matching.
          </span>
        )}
      </div>

      {selectedRole ? (
        <div className="flex flex-wrap items-center gap-4 px-5 py-4">
          <div className="flex flex-wrap items-center gap-1">
            <span className="mr-1 text-sm text-muted">Sort</span>
            {SORT_MODES.map((mode) => (
              <button
                key={mode.value}
                type="button"
                title={mode.hint}
                onClick={() => go({ sort: mode.value })}
                className={clsx(
                  "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                  sort === mode.value ? "bg-brand text-[var(--brand-text)]" : "text-muted hover:text-text",
                )}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <label className="ml-auto flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={!!fullPool}
              onChange={(e) => go({ pool: e.currentTarget.checked ? "all" : null })}
              className="size-4 accent-[var(--brand)]"
            />
            Show full pool
            {hiddenCount > 0 && !fullPool ? (
              <span className="text-faint">({hiddenCount} below the bar)</span>
            ) : null}
          </label>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={!!includeReviewed}
              onChange={(e) => go({ reviewed: e.currentTarget.checked ? "1" : null })}
              className="size-4 accent-[var(--brand)]"
            />
            Include already reviewed
          </label>
        </div>
      ) : (
        <form action={onSubmit} className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Job title" hint="What they say they want.">
            <Input name="q" list="job-titles" defaultValue={initial.q ?? ""} placeholder="Any title" />
            <datalist id="job-titles">
              {JOB_TITLES.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </Field>

          <Field label="Work type" hint="Freelance, contract, and so on.">
            <Select name="workType" defaultValue={initial.workType ?? ""}>
              <option value="">Any</option>
              {WORK_TYPES.map((w) => (
                <option key={w} value={w}>
                  {WORK_TYPE_LABELS[w]}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Skills" hint="Comma separated. All must be present.">
            <Input
              name="skills"
              list="skill-vocabulary"
              defaultValue={initial.skills ?? ""}
              placeholder="React, TypeScript"
            />
          </Field>

          <Field label="Location">
            <LocationInput name="location" defaultValue={initial.location ?? ""} placeholder="Anywhere" />
          </Field>

          <Field label="Seniority">
            <Select name="seniority" defaultValue={initial.seniority ?? ""}>
              <option value="">Any</option>
              {["INTERN", "JUNIOR", "MID", "SENIOR", "LEAD", "PRINCIPAL"].map((s) => (
                <option key={s} value={s}>
                  {s.charAt(0) + s.slice(1).toLowerCase()}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Work style">
            <Select name="remote" defaultValue={initial.remote ?? ""}>
              <option value="">Any</option>
              {["REMOTE", "HYBRID", "ONSITE"].map((s) => (
                <option key={s} value={s}>
                  {s.charAt(0) + s.slice(1).toLowerCase()}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Availability">
            <Select name="availability" defaultValue={initial.availability ?? ""}>
              <option value="">Any</option>
              <option value="ACTIVELY_LOOKING">Actively looking</option>
              <option value="OPEN">Open to offers</option>
            </Select>
          </Field>

          <datalist id="skill-vocabulary">
            {SKILL_VOCABULARY.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>

          <div className="flex items-end gap-2">
            <Button type="submit" size="sm">
              Apply
            </Button>
            <Button
              type="button"
              tone="ghost"
              size="sm"
              onClick={() => router.push("/company/browse")}
            >
              Clear
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
