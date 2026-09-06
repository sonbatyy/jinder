"use client";

import { useState } from "react";
import { Button, Card, CardHeader, Field, Input, Select, Textarea } from "@/components/ui";
import { LocationInput } from "@/components/location-input";
import { Combobox } from "@/components/combobox";
import { searchLanguages } from "@/lib/languages";

export type RepeaterField = {
  name: string;
  label: string;
  hint?: string;
  type?: "text" | "date" | "number" | "url" | "textarea" | "checkbox" | "select" | "location" | "language";
  placeholder?: string;
  required?: boolean;
  options?: string[];
  /** Labels for a select, keyed by option value. Falls back to the value. */
  labels?: Record<string, string>;
  /** Values already used, dropped from the suggestions. */
  exclude?: string[];
};

export type RepeaterItem = {
  id: string;
  primary: string;
  secondary: string;
  meta: string;
  body: string;
};

/**
 * Generic add/remove list used for experience, education, languages and links.
 * Server actions are passed in so each section stays a plain form post.
 */
export function RepeaterSection({
  title,
  description,
  items,
  fields,
  addAction,
  removeAction,
}: {
  title: string;
  description?: string;
  items: RepeaterItem[];
  fields: RepeaterField[];
  addAction: (formData: FormData) => void;
  removeAction: (formData: FormData) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Card>
      <CardHeader
        title={title}
        description={description}
        action={
          <Button tone="neutral" size="sm" onClick={() => setOpen((v) => !v)}>
            {open ? "Cancel" : "Add"}
          </Button>
        }
      />

      {open ? (
        <form
          action={(formData) => {
            addAction(formData);
            setOpen(false);
          }}
          className="grid gap-4 border-b border-border bg-surface-2 p-5 sm:grid-cols-2"
        >
          {fields.map((f) => (
            <div key={f.name} className={f.type === "textarea" ? "sm:col-span-2" : undefined}>
              {f.type === "checkbox" ? (
                <label className="flex h-10 items-center gap-2 text-sm">
                  <input type="checkbox" name={f.name} className="size-4 accent-[var(--brand)]" />
                  {f.label}
                </label>
              ) : (
                <Field label={f.label} required={f.required} hint={f.hint}>
                  {f.type === "textarea" ? (
                    <Textarea name={f.name} placeholder={f.placeholder} rows={3} />
                  ) : f.type === "location" ? (
                    <LocationInput name={f.name} placeholder={f.placeholder} required={f.required} />
                  ) : f.type === "language" ? (
                    <Combobox
                      name={f.name}
                      search={searchLanguages}
                      splitOn={null}
                      placeholder={f.placeholder}
                      required={f.required}
                      exclude={f.exclude}
                    />
                  ) : f.type === "select" ? (
                    <Select name={f.name} defaultValue={f.options?.[3]}>
                      {f.options?.map((o) => (
                        <option key={o} value={o}>
                          {f.labels?.[o] ?? o}
                        </option>
                      ))}
                    </Select>
                  ) : (
                    <Input
                      name={f.name}
                      type={f.type ?? "text"}
                      placeholder={f.placeholder}
                      required={f.required}
                    />
                  )}
                </Field>
              )}
            </div>
          ))}
          <div className="sm:col-span-2">
            <Button type="submit" size="sm">
              Add to profile
            </Button>
          </div>
        </form>
      ) : null}

      <ul className="divide-y divide-[var(--border)]">
        {items.length === 0 ? (
          <li className="px-5 py-6 text-sm text-faint">Nothing here yet.</li>
        ) : (
          items.map((item) => (
            <li key={item.id} className="flex items-start gap-4 px-5 py-4">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{item.primary}</p>
                {item.secondary ? <p className="text-sm text-muted">{item.secondary}</p> : null}
                {item.body ? (
                  <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-muted">{item.body}</p>
                ) : null}
              </div>
              {item.meta ? <span className="shrink-0 text-xs text-faint">{item.meta}</span> : null}
              <form action={removeAction}>
                <input type="hidden" name="id" value={item.id} />
                <button
                  type="submit"
                  className="shrink-0 rounded-lg px-2 py-1 text-xs text-faint transition-colors hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                >
                  Remove
                </button>
              </form>
            </li>
          ))
        )}
      </ul>
    </Card>
  );
}
