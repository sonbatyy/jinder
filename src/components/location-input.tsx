"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { clsx } from "clsx";
import { searchLocations } from "@/lib/cities";

/**
 * Location field with autocomplete from the local city list.
 *
 * A real combobox rather than a datalist: browsers style datalists
 * inconsistently and give no control over ranking, and this needs "man" to
 * offer Manchester before Oman. Free text is always allowed, because the list
 * is 335 cities and the world is bigger than that.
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
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const matches = useMemo(() => (open ? searchLocations(value) : []), [value, open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const choose = (entry: string) => {
    setValue(entry);
    setOpen(false);
    setActive(0);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      setOpen(true);
      return;
    }
    if (!matches.length) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % matches.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i - 1 + matches.length) % matches.length);
    } else if (e.key === "Enter") {
      // Only steal Enter when a suggestion is highlighted, so the form can
      // still be submitted from this field when it is not.
      if (open) {
        e.preventDefault();
        choose(matches[active]);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div ref={wrapRef} className="relative">
      <input
        id={id}
        name={name}
        value={value}
        required={required}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && matches.length ? `${listId}-${active}` : undefined}
        placeholder={placeholder}
        onChange={(e) => {
          setValue(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        className={clsx(
          "w-full rounded-xl border border-border-strong bg-surface px-4 py-2.5 text-sm text-text",
          "placeholder:text-faint transition-[border-color,box-shadow] duration-200",
          "focus:border-[var(--brand-deep)] focus:outline-none focus:shadow-[0_0_0_3px_var(--brand-soft)]",
          "h-11",
          className,
        )}
      />

      {open && matches.length ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-40 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-border bg-surface py-1 shadow-[var(--shadow-pop)]"
        >
          {matches.map((entry, i) => {
            const [city, country] = entry.split(",").map((p) => p.trim());
            return (
              <li
                key={entry}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => {
                  // mousedown, not click: the outside handler fires first on click.
                  e.preventDefault();
                  choose(entry);
                }}
                className={clsx(
                  "cursor-pointer px-4 py-2 text-sm",
                  i === active ? "bg-surface-2 text-text" : "text-muted",
                )}
              >
                <span className="font-medium text-text">{city}</span>
                {country ? <span className="ms-1.5 text-faint">{country}</span> : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
