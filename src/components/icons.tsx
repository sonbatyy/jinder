/**
 * Small stroke icons, drawn inline so there is no icon package to ship.
 *
 * Each one depicts its subject literally rather than being decorative: a
 * profile is a person, confidential mode is a crossed out eye, a role is a
 * briefcase, a queue is a ranked list. The heart is reserved for matching,
 * which is the one thing it actually means here.
 */
const PATHS: Record<string, React.ReactNode> = {
  /** Matching. The only place a heart belongs. */
  heart: (
    <path d="M12 20.3S3.9 15.2 3.9 9.6C3.9 6.6 6.3 4.2 9.2 4.2c1.5 0 2.9.6 3.9 1.7a5.2 5.2 0 0 1 3.9-1.7c2.9 0 5.3 2.4 5.3 5.4 0 5.6-8.1 10.7-8.1 10.7Z" />
  ),
  /** A profile: one person. */
  profile: (
    <>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1" />
    </>
  ),
  /** Confidential mode: an eye with a line through it. */
  hidden: (
    <>
      <path d="M3 12s3.6-6 9-6c1.4 0 2.7.4 3.8 1M21 12s-3.6 6-9 6c-1.5 0-2.8-.4-3.9-1" />
      <circle cx="12" cy="12" r="2.6" />
      <path d="M4 20 20 4" />
    </>
  ),
  /** An open role: a briefcase. */
  role: (
    <>
      <rect x="3" y="7.5" width="18" height="12.5" rx="2.5" />
      <path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5" />
      <path d="M3 12.5h18" />
    </>
  ),
  /** A ranked queue: a list with the top item marked. */
  queue: (
    <>
      <path d="M9 6h11M9 12h11M9 18h11" />
      <path d="M4 5.4l1.2 1.2L7.4 4.2" />
      <circle cx="5" cy="12" r="1" />
      <circle cx="5" cy="18" r="1" />
    </>
  ),
  /** A team: several people. */
  team: (
    <>
      <circle cx="9.5" cy="8" r="3.2" />
      <path d="M3.5 19v-.8a4.5 4.5 0 0 1 4.5-4.5h3a4.5 4.5 0 0 1 4.5 4.5v.8" />
      <path d="M16.5 5.2a3.2 3.2 0 0 1 0 5.6M18 13.9a4.5 4.5 0 0 1 3 4.3v.8" />
    </>
  ),
  /** A conversation. */
  chat: (
    <>
      <path d="M20 12.2a7 7 0 0 1-7 7H8.4L4 21.7l1-3.9a7 7 0 0 1 6-13.6h2a7 7 0 0 1 7 7Z" />
      <path d="M9 11h6M9 14h4" />
    </>
  ),
  /** Money. */
  billing: (
    <>
      <rect x="2.5" y="5.5" width="19" height="13" rx="2.5" />
      <path d="M2.5 10h19" />
      <path d="M6 14.5h4" />
    </>
  ),
  /** Verification and trust. */
  verified: (
    <>
      <path d="M12 3.2l7 2.8v5.3c0 4.4-3 8.2-7 9.5-4-1.3-7-5.1-7-9.5V6l7-2.8Z" />
      <path d="M9.2 12l2 2 3.6-3.8" />
    </>
  ),
  /** Getting started. */
  start: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M10 8.8l6 3.2-6 3.2V8.8Z" />
    </>
  ),
  /** A magnifier, for the search field. */
  search: (
    <>
      <circle cx="10.8" cy="10.8" r="6.3" />
      <path d="M15.4 15.4 20 20" />
    </>
  ),
  /** Taking your data with you. */
  data: (
    <>
      <path d="M12 3.5v10" />
      <path d="M8.2 10l3.8 3.8 3.8-3.8" />
      <path d="M4.5 16v2.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V16" />
    </>
  ),
};

export function Icon({
  name,
  className,
  size = 20,
}: {
  name: string;
  className?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {PATHS[name] ?? PATHS.start}
    </svg>
  );
}
