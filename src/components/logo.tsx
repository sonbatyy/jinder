import { clsx } from "clsx";

/**
 * A heart on a rose tile, with a blush card peeking out behind it
 * as a nod to the second card in the deck. Both colours are palette tokens, so
 * the mark reskins with the rest of the app.
 */
export function Logo({ className, mark = true }: { className?: string; mark?: boolean }) {
  return (
    <span className={clsx("inline-flex items-center gap-2 font-semibold tracking-tight", className)}>
      {mark ? (
        <svg width="28" height="28" viewBox="0 0 64 64" aria-hidden className="shrink-0">
          <rect x="10" y="6" width="48" height="48" rx="13" fill="var(--blush)" />
          <rect x="4" y="10" width="48" height="48" rx="13" fill="var(--accent)" />
          <path
            d="M28 46S15.5 38.6 15.5 30.6c0-4.2 3.3-7.6 7.3-7.6 2.3 0 4.5 1.1 5.8 2.9 1.3-1.8 3.5-2.9 5.8-2.9 4 0 7.3 3.4 7.3 7.6C41.7 38.6 28 46 28 46Z"
            fill="#ffffff"
          />
        </svg>
      ) : null}
      <span className="text-lg">jinder</span>
    </span>
  );
}
