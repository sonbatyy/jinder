"use client";

import { searchLocations } from "@/lib/cities";
import { Combobox } from "@/components/combobox";

/** The location field, everywhere a place is typed. */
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
    />
  );
}
