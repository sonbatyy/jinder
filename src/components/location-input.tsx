"use client";

import { searchLocations } from "@/lib/cities";
import { Combobox } from "@/components/combobox";

/**
 * The location field, everywhere a place is typed.
 *
 * It does not open on focus. There are 730 cities and a list of them means
 * nothing until you have typed something, so the suggestions wait for you.
 * The chevron still opens the full list for anybody who wants to browse it.
 */
export function LocationInput({
  name,
  defaultValue = "",
  placeholder = "Start typing a city",
  id,
  required,
  className,
}: {
  name: string;
  defaultValue?: string;
  placeholder?: string;
  id?: string;
  required?: boolean;
  className?: string;
}) {
  return (
    <Combobox
      name={name}
      search={searchLocations}
      defaultValue={defaultValue}
      placeholder={placeholder}
      id={id}
      required={required}
      className={className}
      openOnFocus={false}
    />
  );
}
