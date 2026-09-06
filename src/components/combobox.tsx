"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { clsx } from "clsx";
import { ChevronButton, FIELD_BOX, PANEL } from "@/components/dropdown";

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
  /**
   * Whether landing in the box is enough to show the list. Off for places,
   * where the list is 730 long and only means something once you have typed.
   */
  openOnFocus = true,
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
}) {
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  /*
    An empty box shows everything, scrolling, because the chevron is a request
    to see the whole list rather than a sample of it. Typing narrows it.
  */
  const matches = useMemo(
    () => (open ? search(value, value.trim() ? 60 : Number.MAX_SAFE_INTEGER) : []),
    [value, open, search],
  );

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
      {/*
        The value posts from a hidden input and the visible box is nameless.
        Safari decides a field called "location" is an address and plants its
        own contact icon inside, which landed next to our chevron. A box with
        no telling name gets no icon.
      */}
      <input type="hidden" name={name} value={value} />

      <input
        id={id}
        value={value}
        required={required}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        data-1p-ignore
        data-lpignore="true"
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
        onFocus={() => openOnFocus && setOpen(true)}
        onKeyDown={onKeyDown}
        className={clsx(FIELD_BOX, "placeholder:text-faint", className)}
      />

      <ChevronButton open={open} onToggle={() => setOpen((v) => !v)} />

      {open && matches.length ? (
        <ul
          id={listId}
          role="listbox"
          className={PANEL}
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
