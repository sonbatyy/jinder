"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { clsx } from "clsx";

/**
 * One dropdown, used for every list long enough to need typing.
 *
 * A real combobox rather than a datalist: browsers style datalists
 * inconsistently and give no control over ranking, and ranking is the whole
 * point here, "man" should offer Manchester before Oman. Free text is always
 * allowed, because no list of places or languages is ever complete.
 *
 * Everything with a chevron in this product renders from here or from Select,
 * and the two are deliberately identical to look at.
 */
export function Combobox({
  name,
  search,
  defaultValue = "",
  placeholder,
  id,
  required,
  className,
  /** Splits an option into a bold part and a grey part, on this separator. */
  splitOn = ",",
}: {
  name: string;
  search: (query: string) => string[];
  defaultValue?: string;
  placeholder?: string;
  id?: string;
  required?: boolean;
  className?: string;
  splitOn?: string | null;
}) {
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const matches = useMemo(() => (open ? search(value) : []), [value, open, search]);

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
      // Only steal Enter while a suggestion is highlighted, so the form can
      // still be submitted from this field when it is not.
      if (open) {
        e.preventDefault();
        choose(matches[active]);
      }
    } else if (e.key === "Escape" || e.key === "Tab") {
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
          "h-11 w-full rounded-xl border border-border-strong bg-surface pl-4 pr-10 text-sm text-text",
          "placeholder:text-faint transition-[border-color,box-shadow] duration-200",
          "focus:border-[var(--brand-deep)] focus:outline-none focus:shadow-[0_0_0_3px_var(--brand-soft)]",
          className,
        )}
      />

      <button
        type="button"
        tabIndex={-1}
        aria-label={open ? "Hide suggestions" : "Show suggestions"}
        onMouseDown={(e) => {
          e.preventDefault();
          setOpen((v) => !v);
        }}
        className="absolute right-1 top-1 flex size-9 items-center justify-center rounded-lg text-muted transition-colors hover:text-text"
      >
        <Chevron open={open} />
      </button>

      {open && matches.length ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-40 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-border bg-surface py-1 shadow-[var(--shadow-pop)]"
        >
          {matches.map((entry, i) => {
            const [head, tail] = splitOn
              ? [entry.split(splitOn)[0].trim(), entry.split(splitOn).slice(1).join(splitOn).trim()]
              : [entry, ""];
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
                <span className="font-medium text-text">{head}</span>
                {tail ? <span className="ms-1.5 text-faint">{tail}</span> : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

/** The same mark the plain Select uses, so the two read as one control. */
export function Chevron({ open = false }: { open?: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      aria-hidden
      className={clsx("transition-transform duration-200", open && "rotate-180")}
    >
      <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
