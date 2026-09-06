"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { clsx } from "clsx";

/**
 * The one dropdown shell: the box, the chevron and the panel.
 *
 * Both the searchable Combobox and the plain Dropdown render through these, so
 * every dropdown in the product is the same object whether or not you can type
 * into it. A native <select> could never be, because its popup is drawn by the
 * operating system and takes none of our styling.
 */
export const FIELD_BOX =
  "h-11 w-full rounded-xl border border-border-strong bg-surface pl-4 pr-11 text-sm text-text " +
  "transition-[border-color,box-shadow] duration-200 " +
  "focus:border-[var(--brand-deep)] focus:outline-none focus:shadow-[0_0_0_3px_var(--brand-soft)]";

export const PANEL =
  "absolute z-40 mt-1 max-h-72 w-full overflow-y-auto overscroll-contain rounded-xl " +
  "border border-border bg-surface py-1 shadow-[var(--shadow-pop)]";

/** Always inside the box, never beside it. */
export function ChevronButton({
  open,
  onToggle,
}: {
  open: boolean;
  onToggle?: () => void;
}) {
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

export type DropdownOption = { value: string; label: string; disabled?: boolean; group?: string };

/**
 * A dropdown you pick from, with our own panel rather than the browser's.
 *
 * The value rides in a hidden input, so it posts exactly like a select did and
 * every form around it is unchanged.
 */
export function Dropdown({
  name,
  options,
  value,
  defaultValue,
  onChange,
  required,
  disabled,
  placeholder = "Choose one",
  className,
  id,
}: {
  name?: string;
  options: DropdownOption[];
  /** Controlled. Leave out and pass defaultValue to let it manage itself. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  id?: string;
}) {
  const [inner, setInner] = useState(defaultValue ?? options[0]?.value ?? "");
  const current = value ?? inner;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const listId = useId();

  const selected = options.find((o) => o.value === current);
  const pickable = useMemo(() => options.filter((o) => !o.disabled), [options]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  // Open onto the current choice rather than the top of a long list.
  useEffect(() => {
    if (!open) return;
    const i = options.findIndex((o) => o.value === current);
    setActive(i < 0 ? 0 : i);
  }, [open, current, options]);

  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const choose = (option: DropdownOption) => {
    if (option.disabled) return;
    if (value === undefined) setInner(option.value);
    onChange?.(option.value);
    setOpen(false);
  };

  const step = (delta: number) => {
    if (!pickable.length) return;
    const from = options[active];
    const i = pickable.findIndex((o) => o.value === from?.value);
    const next = pickable[(i + delta + pickable.length) % pickable.length];
    setActive(options.findIndex((o) => o.value === next.value));
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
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
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (options[active]) choose(options[active]);
    } else if (e.key === "Escape" || e.key === "Tab") {
      setOpen(false);
    } else if (e.key.length === 1) {
      // Type a letter to jump, the way a native select does.
      const now = Date.now();
      typed.current = {
        text: now - typed.current.at < 700 ? typed.current.text + e.key : e.key,
        at: now,
      };
      const hit = pickable.find((o) =>
        o.label.toLowerCase().startsWith(typed.current.text.toLowerCase()),
      );
      if (hit) setActive(options.findIndex((o) => o.value === hit.value));
    }
  };

  let lastGroup: string | undefined;

  return (
    <div ref={wrapRef} className="relative">
      {name ? <input type="hidden" name={name} value={current} /> : null}

      <button
        id={id}
        type="button"
        disabled={disabled}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-required={required}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={onKeyDown}
        className={clsx(
          FIELD_BOX,
          "flex items-center text-left disabled:cursor-not-allowed disabled:opacity-60",
          !selected?.label && "text-faint",
          className,
        )}
      >
        <span className="truncate">{selected?.label || placeholder}</span>
      </button>

      <ChevronButton open={open} />

      {open ? (
        <ul ref={listRef} id={listId} role="listbox" className={PANEL}>
          {options.map((o, i) => {
            const header = o.group && o.group !== lastGroup ? o.group : null;
            lastGroup = o.group;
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
                  <span className={clsx(o.value === current && "font-medium text-text")}>
                    {o.label}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

/** Reads `<option>` and `<optgroup>` children into the flat list Dropdown wants. */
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
    // A fragment or anything else wrapping options.
    if (el.props && "children" in el.props) walk(el.props.children as ReactNode, group);
  };

  walk(children);
  return out;
}
