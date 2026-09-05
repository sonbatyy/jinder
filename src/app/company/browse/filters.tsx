"use client";

import { useRouter } from "next/navigation";
import { clsx } from "clsx";
import { SKILL_VOCABULARY } from "@/lib/cv/vocabulary";
import { JOB_TITLES, WORK_TYPES, WORK_TYPE_LABELS } from "@/lib/job-titles";
import { Button, Card, Field, Input, Select } from "@/components/ui";
import { LocationInput } from "@/components/location-input";

export type BrowseMode = "anyone" | "roles";

/**
 * Two ways to look for somebody, and you choose between them first.
 *
 * Anyone is a plain search over every candidate on jinder, for when you are
 * curious or hiring for something you have not written down yet. My roles
 * scores people against the jobs you are actually running and hands you the
 * swipe actions, either across all of them at once or one at a time.
 *
 * Everything else that used to live up here is gone or folded into one
 * toggle, because a control you have to think about is a control that slows
 * the answer down.
 */
export function BrowseFilters({
  initial,
  mode,
  roles,
  selectedRole,
  showEverything,
  hiddenCount = 0,
}: {
  initial: Record<string, string | undefined>;
  mode: BrowseMode;
  roles: { id: string; title: string }[];
  selectedRole: string | null;
  showEverything?: boolean;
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
    for (const [key, value] of formData.entries()) {
      const v = String(value).trim();
      if (v) params.set(key, v);
    }
    router.push(`/company/browse?${params.toString()}`);
  };

  return (
    <Card className="overflow-hidden">
      <div
        role="tablist"
        aria-label="How to look"
        className="grid grid-cols-2 gap-1 border-b border-border bg-surface-2 p-2"
      >
        <ModeTab
          on={mode === "anyone"}
          label="Anyone"
          hint="Search every candidate"
          onClick={() => go({ mode: null, role: null, everything: null })}
        />
        <ModeTab
          on={mode === "roles"}
          label="People for my roles"
          hint="Ranked against the jobs you are hiring for"
          onClick={() => go({ mode: "roles", q: null, skills: null, role: null })}
        />
      </div>

      {mode === "roles" && roles.length > 0 ? (
        <div className="flex flex-wrap items-center gap-3 px-5 py-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <RoleChip on={!selectedRole} label="Any of my roles" onClick={() => go({ role: null })} />
            {roles.map((r) => (
              <RoleChip
                key={r.id}
                on={selectedRole === r.id}
                label={r.title}
                onClick={() => go({ role: r.id })}
              />
            ))}
          </div>

          <label className="ml-auto flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={!!showEverything}
              onChange={(e) => go({ everything: e.currentTarget.checked ? "1" : null })}
              className="size-4 accent-[var(--brand)]"
            />
            Show everyone, even below the bar
            {hiddenCount > 0 && !showEverything ? (
              <span className="text-faint">({hiddenCount} hidden)</span>
            ) : null}
          </label>
        </div>
      ) : mode === "roles" ? null : (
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
              Search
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

function ModeTab({
  on,
  label,
  hint,
  onClick,
}: {
  on: boolean;
  label: string;
  hint: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={on}
      onClick={onClick}
      className={clsx(
        "rounded-xl px-4 py-3 text-left transition-colors",
        on ? "bg-surface shadow-sm" : "text-muted hover:text-text",
      )}
    >
      <span className={clsx("block text-sm font-semibold", on && "text-accent")}>{label}</span>
      <span className="block text-xs text-faint">{hint}</span>
    </button>
  );
}

function RoleChip({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={clsx(
        "rounded-full border px-3 py-1.5 text-sm transition-colors",
        on
          ? "border-transparent bg-accent-soft font-semibold text-accent"
          : "border-border-strong text-muted hover:text-text",
      )}
    >
      {label}
    </button>
  );
}
