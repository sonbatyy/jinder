"use client";

import { Picker } from "@/components/dropdown";

/**
 * A field whose list is too long to hold in the page, ranked as you type.
 *
 * Free text is always allowed: no list of places, languages or skills is ever
 * finished, and nobody should be told their own does not exist.
 */
export function Combobox({
  name,
  search,
  defaultValue = "",
  placeholder,
  id,
  required,
  className,
  splitOn = ",",
  openOnFocus = true,
  exclude,
}: {
  name: string;
  search: (query: string, limit?: number) => string[];
  defaultValue?: string;
  placeholder?: string;
  id?: string;
  required?: boolean;
  className?: string;
  splitOn?: string | null;
  openOnFocus?: boolean;
  /** Anything already chosen elsewhere, dropped from the suggestions. */
  exclude?: string[];
}) {
  return (
    <Picker
      free
      name={name}
      search={search}
      defaultValue={defaultValue}
      placeholder={placeholder}
      id={id}
      required={required}
      className={className}
      splitOn={splitOn ?? undefined}
      openOnFocus={openOnFocus}
      exclude={exclude}
    />
  );
}
