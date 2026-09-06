import { clsx } from "clsx";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

// ------------------------------------------------------------ surfaces

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={clsx(
        "rounded-2xl border border-border bg-surface",
        className,
      )}
      {...props}
    />
  );
}

/** Pink panel used to hold a form. White fields sit inside it. */
export function FormPanel({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={clsx("rounded-2xl border border-border bg-surface-2 p-6 sm:p-8", className)}
      {...props}
    />
  );
}

export function CardHeader({
  title,
  description,
  action,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
      <div className="min-w-0">
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        {description ? <p className="mt-0.5 text-sm text-muted">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p> : null}
      </div>
      {action}
    </header>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon = "◇",
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border-strong bg-surface/50 px-6 py-14 text-center">
      <div aria-hidden className="text-2xl text-faint">
        {icon}
      </div>
      <p className="font-medium">{title}</p>
      {description ? <p className="max-w-md text-sm text-muted">{description}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

// ------------------------------------------------------------ controls

type ButtonTone = "brand" | "like" | "neutral" | "ghost" | "danger" | "ok";
type ButtonSize = "sm" | "md" | "lg";

const TONES: Record<ButtonTone, string> = {
  brand:
    "bg-brand text-[var(--brand-text)] border-transparent hover:bg-brand-strong hover:shadow-[0_14px_30px_-14px_rgb(26_79_122_/_0.55)]",
  /* Expressing interest is the one warm action in the product. */
  like:
    "bg-[var(--accent)] text-white border-transparent hover:brightness-110 hover:shadow-[0_14px_30px_-14px_rgb(189_58_97_/_0.55)]",
  neutral: "bg-transparent text-text hover:bg-surface-2 border-border-strong",
  ghost: "bg-transparent text-muted hover:text-text hover:bg-surface-2 border-transparent",
  danger: "bg-[var(--danger-soft)] text-[var(--danger)] hover:brightness-95 border-transparent",
  ok: "bg-[var(--ok-soft)] text-[var(--ok)] hover:brightness-95 border-transparent",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-[13px]",
  md: "h-10 px-5 text-sm",
  lg: "h-12 px-7 text-[15px]",
};

export function buttonClass(tone: ButtonTone = "brand", size: ButtonSize = "md", extra?: string) {
  return clsx(
    "inline-flex items-center justify-center gap-2 rounded-full border font-semibold cursor-pointer",
    "transition-[transform,background-color,box-shadow,border-color] duration-200 ease-out",
    "hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]",
    "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0",
    TONES[tone],
    SIZES[size],
    extra,
  );
}

export function Button({
  tone = "brand",
  size = "md",
  className,
  ...props
}: ComponentProps<"button"> & { tone?: ButtonTone; size?: ButtonSize }) {
  return <button className={buttonClass(tone, size, className)} {...props} />;
}

export function ButtonLink({
  tone = "brand",
  size = "md",
  className,
  ...props
}: ComponentProps<typeof Link> & { tone?: ButtonTone; size?: ButtonSize }) {
  return <Link className={buttonClass(tone, size, className)} {...props} />;
}

export function Field({
  label,
  hint,
  error,
  children,
  required,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center gap-1 text-sm font-medium">
        {label}
        {required ? (
          <span className="text-brand" aria-hidden>
            *
          </span>
        ) : null}
      </span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs text-[var(--danger)]">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-faint">{hint}</span>
      ) : null}
    </label>
  );
}

/*
  Fields are always white with a border, so they read as fields on any
  surface. Where a form wants emphasis, tint the card behind it pink and let
  the white fields sit inside: never tint the field itself.
*/
const CONTROL =
  "w-full rounded-xl border border-border-strong bg-surface px-4 py-2.5 text-sm text-text " +
  "placeholder:text-faint transition-[border-color,background-color,box-shadow] duration-200 " +
  "focus:border-[var(--brand-deep)] focus:outline-none " +
  "focus:shadow-[0_0_0_3px_var(--brand-soft)]";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={clsx(CONTROL, "h-11", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={clsx(CONTROL, "min-h-24 resize-y", className)} {...props} />;
}

/**
 * The plain dropdown, for lists short enough not to need typing.
 *
 * appearance-none removed the browser's own arrow and nothing replaced it, so
 * these read as text boxes you could not type in. The chevron is drawn here
 * instead, the same one the Combobox uses, so every dropdown in the product
 * looks like the same control whether or not it is searchable.
 */
export function Select({
  className,
  wrapperClassName,
  ...props
}: ComponentProps<"select"> & { wrapperClassName?: string }) {
  return (
    <span className={clsx("relative block", wrapperClassName)}>
      <select className={clsx(CONTROL, "h-11 appearance-none pr-10", className)} {...props} />
      <span
        aria-hidden
        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </span>
  );
}

// ------------------------------------------------------------ indicators

type BadgeTone = "neutral" | "brand" | "ok" | "warn" | "danger" | "accent" | "trust" | "money" | "craft";

const BADGE_TONES: Record<BadgeTone, string> = {
  neutral: "bg-surface-2 text-muted",
  brand: "bg-brand-soft text-[var(--brand-deep)]",
  ok: "bg-[var(--ok-soft)] text-[var(--ok)]",
  warn: "bg-[var(--warn-soft)] text-[var(--warn)]",
  danger: "bg-[var(--danger-soft)] text-[var(--danger)]",
  accent: "bg-accent-soft text-accent",
  trust: "bg-[var(--tone-trust-soft)] text-[var(--tone-trust)]",
  money: "bg-[var(--tone-money-soft)] text-[var(--tone-money)]",
  craft: "bg-[var(--tone-craft-soft)] text-[var(--tone-craft)]",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: ComponentProps<"span"> & { tone?: BadgeTone }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
        BADGE_TONES[tone],
        className,
      )}
      {...props}
    />
  );
}

/** Circular score dial used on candidate cards and role cards. */
export function ScoreRing({
  score,
  size = 52,
  label,
}: {
  score: number;
  size?: number;
  label?: string;
}) {
  const stroke = size < 44 ? 4 : 5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const tone = score >= 80 ? "var(--ok)" : score >= 60 ? "var(--brand-deep)" : "var(--warn)";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label ?? `Match score ${score} out of 100`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={tone}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - score / 100)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center font-semibold tabular-nums"
        style={{ fontSize: size * 0.3 }}
      >
        {score}
      </span>
    </div>
  );
}

export function Meter({ value, tone = "brand" }: { value: number; tone?: "brand" | "ok" | "warn" }) {
  const color = tone === "ok" ? "var(--ok)" : tone === "warn" ? "var(--warn)" : "var(--brand-deep)";
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2" role="presentation">
      <div
        className="h-full rounded-full transition-[width] duration-500"
        style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }}
      />
    </div>
  );
}

export function Avatar({
  name,
  src,
  size = 40,
}: {
  name: string;
  src?: string | null;
  size?: number;
}) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-full bg-accent-soft font-semibold text-accent"
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials || "?"}
    </span>
  );
}

export function Alert({
  tone = "neutral",
  title,
  children,
}: {
  tone?: "neutral" | "warn" | "danger" | "ok" | "accent";
  title?: string;
  children: ReactNode;
}) {
  const tones = {
    neutral: "bg-surface-2 text-muted border-border",
    warn: "bg-[var(--warn-soft)] text-[var(--warn)] border-transparent",
    danger: "bg-[var(--danger-soft)] text-[var(--danger)] border-transparent",
    ok: "bg-[var(--ok-soft)] text-[var(--ok)] border-transparent",
    accent: "bg-accent-soft text-accent border-transparent",
  } as const;
  return (
    <div className={clsx("rounded-xl border px-4 py-3 text-sm", tones[tone])}>
      {title ? <p className="font-semibold">{title}</p> : null}
      <div className={title ? "mt-0.5" : undefined}>{children}</div>
    </div>
  );
}
