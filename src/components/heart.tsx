import { clsx } from "clsx";

/**
 * The heart, and there is only one of it.
 *
 * The product used to draw four: the mark in the logo, a path in the icon set,
 * and the ♥ and ♡ text glyphs scattered through buttons and badges. The glyphs
 * were the worst of it, because a character renders in whatever the platform's
 * emoji or symbol font decides, so the same button had a different heart on a
 * Mac, on Windows and on Android. This is the logo's own shape, and everything
 * that shows a heart shows this.
 */
export const HEART_PATH =
  "M12 20.3S3.9 15.2 3.9 9.6C3.9 6.6 6.3 4.2 9.2 4.2c1.5 0 2.9.6 3.9 1.7a5.2 5.2 0 0 1 3.9-1.7c2.9 0 5.3 2.4 5.3 5.4 0 5.6-8.1 10.7-8.1 10.7Z";

export function Heart({
  filled = true,
  size = 16,
  className,
}: {
  /** Outline means not yet, filled means yes. */
  filled?: boolean;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={filled ? 0 : 1.9}
      className={clsx("inline-block shrink-0 align-[-0.15em]", className)}
    >
      <path d={HEART_PATH} strokeLinejoin="round" />
    </svg>
  );
}
