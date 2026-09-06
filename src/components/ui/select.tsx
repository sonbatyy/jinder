"use client";

import { clsx } from "clsx";
import type { ComponentProps } from "react";
import { Picker, optionsFromChildren } from "@/components/dropdown";

/**
 * The plain dropdown.
 *
 * Same API as the native select it replaces, options and optgroups and all, so
 * every form around it is untouched. What it no longer is, is a native select:
 * those draw their popup in the operating system, which takes none of our
 * styling, so a select and the searchable combobox beside it could never look
 * like the same control. This renders our own panel, and the chevron sits
 * inside the box because it is part of the box rather than an icon parked next
 * to it.
 *
 * Its own module, and a client one, because it hands a change handler to a
 * client component and a server component cannot pass a function across that
 * boundary.
 */
export function Select({
  children,
  className,
  wrapperClassName,
  name,
  value,
  defaultValue,
  onChange,
  required,
  disabled,
  id,
}: Omit<ComponentProps<"select">, "onChange" | "value" | "defaultValue"> & {
  wrapperClassName?: string;
  value?: string;
  defaultValue?: string;
  /** Kept select shaped, so `e.target.value` still reads at the call sites. */
  onChange?: (event: { target: { name: string; value: string } }) => void;
}) {
  const options = optionsFromChildren(children);
  // A select always had a value: the first option when nothing was chosen.
  const fallback = typeof defaultValue === "string" ? defaultValue : options[0]?.value;
  return (
    <span className={clsx("block", wrapperClassName)}>
      <Picker
        id={id}
        name={name}
        options={options}
        placeholder="Choose one"
        value={typeof value === "string" ? value : undefined}
        defaultValue={fallback}
        onChange={(next: string) => onChange?.({ target: { name: name ?? "", value: next } })}
        required={required}
        disabled={disabled}
        className={className}
      />
    </span>
  );
}
