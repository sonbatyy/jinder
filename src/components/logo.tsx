import { clsx } from "clsx";
import { HEART_PATH } from "@/components/heart";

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
          {/* The same path the Heart component draws, scaled into this box. */}
          <g transform="translate(9.6 16.7) scale(1.51)">
            <path d={HEART_PATH} fill="#ffffff" />
          </g>
        </svg>
      ) : null}
      <span className="text-lg">jinder</span>
    </span>
  );
}
