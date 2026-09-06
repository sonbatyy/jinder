"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { clsx } from "clsx";

/**
 * One picker, behind every dropdown in the product.
 *
 * There used to be four kinds: a native select, a searchable combobox, an
 * input wired to a datalist, and a plain text box. They looked like four
 * different controls because they were, and a native select can never be made
 * to match, since its popup is drawn by the operating system.
 *
 * This is all of them. You can always type to filter, the chevron always opens
 * the whole list, the list always scrolls, and anything already chosen
 * elsewhere is dropped from it. Two flavours only:
 *
 *   strict   pick from the list, which is what a select was for
 *   free     the list is a suggestion and your own text is fine
 *
 * Places set openOnFocus false, because 727 cities mean nothing until you have
 * typed something. Everything else opens on focus with the list expanded.
 */

export const FIELD_BOX =
  "h-11 w-full rounded-xl border border-border-strong bg-surface pl-4 pr-11 text-sm text-text " +
  "placeholder:text-faint transition-[border-color,box-shadow] duration-200 " +
  "focus:border-[var(--brand-deep)] focus:outline-none focus:shadow-[0_0_0_3px_var(--brand-soft)]";

export const PANEL =
  "absolute z-40 mt-1 max-h-72 w-full overflow-y-auto overscroll-contain rounded-xl " +
  "border border-border bg-surface py-1 shadow-[var(--shadow-pop)]";

export type DropdownOption = { value: string; label: string; disabled?: boolean; group?: string };

export function Picker({
  name,
  options,
  search,
  value,
  defaultValue,
  onChange,
  free = false,
  openOnFocus = true,
  exclude,
  required,
  disabled,
  placeholder,
  className,
  id,
  /** Splits a suggestion into a bold half and a grey half, for "City, Country". */
  splitOn,
}: {
  name?: string;
  /** A fixed list. Give this or `search`, not both. */
  options?: DropdownOption[];
  /** A list too long to hold in the page, ranked as you type. */
  search?: (query: string, limit?: number) => string[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  free?: boolean;
  openOnFocus?: boolean;
  exclude?: string[];
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  id?: string;
  splitOn?: string;
}) {
  const [inner, setInner] = useState(defaultValue ?? "");
  const current = value ?? inner;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [typing, setTyping] = useState(false);
  const [active, setActive] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  const blocked = useMemo(() => new Set(exclude ?? []), [exclude]);

  const all: DropdownOption[] = useMemo(() => {
    if (options) return options.filter((o) => o.value === current || !blocked.has(o.value));
    if (!search) return [];
    const found = search(query.trim() ? query : "", query.trim() ? 60 : Number.MAX_SAFE_INTEGER);
    return found.filter((v) => !blocked.has(v)).map((v) => ({ value: v, label: v }));
  }, [options, search, query, blocked, current]);

  // A fixed list filters here; a searched one was filtered by the search.
  const shown = useMemo(() => {
    if (!options || !typing || !query.trim()) return all;
    const q = query.trim().toLowerCase();
    const starts = all.filter((o) => o.label.toLowerCase().startsWith(q));
    const has = all.filter(
      (o) => !o.label.toLowerCase().startsWith(q) && o.label.toLowerCase().includes(q),
    );
    return [...starts, ...has];
  }, [all, options, query, typing]);

  const selected = options?.find((o) => o.value === current);
  const label = selected?.label ?? current;
  const text = typing ? query : label;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  });

  // Open onto what is already chosen, not the top of a long list.
  useEffect(() => {
    if (!open || typing) return;
    const i = shown.findIndex((o) => o.value === current);
    setActive(i < 0 ? 0 : i);
  }, [open, typing, current, shown]);

  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [open, active, shown]);

  const commit = (next: string) => {
    if (value === undefined) setInner(next);
    onChange?.(next);
  };

  const close = () => {
    setOpen(false);
    // Free text stands on its own; a strict field snaps back to its choice.
    if (typing && free && query.trim()) commit(query.trim());
    setTyping(false);
    setQuery("");
  };

  const choose = (option: DropdownOption) => {
    if (option.disabled) return;
    commit(option.value);
    setOpen(false);
    setTyping(false);
    setQuery("");
  };

  const pickable = shown.filter((o) => !o.disabled);

  const step = (delta: number) => {
    if (!pickable.length) return;
    const from = shown[active];
    const i = pickable.findIndex((o) => o.value === from?.value);
    const next = pickable[(i + delta + pickable.length) % pickable.length];
    setActive(shown.findIndex((o) => o.value === next.value));
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp"].includes(e.key)) {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      step(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      step(-1);
    } else if (e.key === "Enter") {
      if (shown[active]) {
        e.preventDefault();
        choose(shown[active]);
      } else if (free) {
        e.preventDefault();
        close();
      }
    } else if (e.key === "Escape" || e.key === "Tab") {
      close();
    }
  };

  let lastGroup: string | undefined;

  return (
    <div ref={wrapRef} className="relative">
      {/*
        The value posts from here and the visible box is nameless. Safari reads
        a field called "location" as an address and plants its own contact icon
        inside it, which landed on top of our chevron.
      */}
      {name ? <input type="hidden" name={name} value={current} /> : null}

      <input
        id={id}
        value={text}
        disabled={disabled}
        placeholder={placeholder}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        data-1p-ignore
        data-lpignore="true"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-required={required}
        aria-autocomplete="list"
        aria-activedescendant={open && shown.length ? `${listId}-${active}` : undefined}
        onChange={(e) => {
          setTyping(true);
          setQuery(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => openOnFocus && setOpen(true)}
        onMouseDown={() => !open && openOnFocus && setOpen(true)}
        onKeyDown={onKeyDown}
        className={clsx(FIELD_BOX, "disabled:cursor-not-allowed disabled:opacity-60", className)}
      />

      <ChevronButton open={open} onToggle={() => (open ? close() : setOpen(true))} />

      {open && shown.length ? (
        <ul ref={listRef} id={listId} role="listbox" className={PANEL}>
          {shown.map((o, i) => {
            const header = o.group && o.group !== lastGroup ? o.group : null;
            lastGroup = o.group;
            const [head, tail] = splitOn
              ? [o.label.split(splitOn)[0].trim(), o.label.split(splitOn).slice(1).join(splitOn).trim()]
              : [o.label, ""];
            return (
              <li key={`${o.group ?? ""}:${o.value}`}>
                {header ? (
                  <p className="px-4 pb-1 pt-2.5 text-xs font-semibold uppercase tracking-wide text-faint">
                    {header}
                  </p>
                ) : null}
                <div
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={o.value === current}
                  aria-disabled={o.disabled}
                  data-active={i === active}
                  onMouseEnter={() => !o.disabled && setActive(i)}
                  onMouseDown={(e) => {
                    // mousedown, not click: the outside handler fires first.
                    e.preventDefault();
                    choose(o);
                  }}
                  className={clsx(
                    "px-4 py-2 text-sm",
                    o.disabled
                      ? "cursor-not-allowed text-faint"
                      : i === active
                        ? "cursor-pointer bg-surface-2 text-text"
                        : "cursor-pointer text-muted",
                  )}
                >
                  <span className={clsx(o.value === current ? "font-semibold text-text" : "font-medium text-text")}>
                    {head}
                  </span>
                  {tail ? <span className="ms-1.5 text-faint">{tail}</span> : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

/** Always inside the box, hard against the right edge. */
export function ChevronButton({ open, onToggle }: { open: boolean; onToggle?: () => void }) {
  return (
    <span
      aria-hidden
      onMouseDown={
        onToggle
          ? (e) => {
              e.preventDefault();
              onToggle();
            }
          : undefined
      }
      className={clsx(
        "absolute right-3 top-1/2 flex size-5 -translate-y-1/2 items-center justify-center text-muted",
        onToggle ? "cursor-pointer" : "pointer-events-none",
      )}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        className={clsx("transition-transform duration-200", open && "rotate-180")}
      >
        <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

/** Reads `<option>` and `<optgroup>` children into the flat list Picker wants. */
export function optionsFromChildren(children: ReactNode): DropdownOption[] {
  const out: DropdownOption[] = [];

  const walk = (node: ReactNode, group?: string) => {
    if (node === null || node === undefined || typeof node === "boolean") return;
    if (Array.isArray(node)) {
      node.forEach((child) => walk(child, group));
      return;
    }
    if (typeof node !== "object" || !("type" in node)) return;

    const el = node as { type: unknown; props: Record<string, unknown> };
    if (el.type === "optgroup") {
      walk(el.props.children as ReactNode, String(el.props.label ?? ""));
      return;
    }
    if (el.type === "option") {
      const label =
        typeof el.props.children === "string"
          ? el.props.children
          : Array.isArray(el.props.children)
            ? el.props.children.filter((c) => typeof c === "string").join("")
            : String(el.props.children ?? "");
      out.push({
        value: String(el.props.value ?? label),
        label,
        disabled: !!el.props.disabled,
        group,
      });
      return;
    }
    if (el.props && "children" in el.props) walk(el.props.children as ReactNode, group);
  };

  walk(children);
  return out;
}
