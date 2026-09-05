/*
  Inline SVG illustrations. No external assets, no image requests, and they
  inherit the palette tokens so they reskin with everything else.

  Each one shows a real surface from the product rather than a generic blob:
  the swipe card, the profile strength meter, the ranked queue, the chat.
*/

function Frame({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div className="relative">
      {/* focal glow behind the artwork */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-6 -z-10 rounded-full opacity-70 blur-3xl"
        style={{
          background:
            "radial-gradient(closest-side, var(--tone-match-soft), transparent 72%)",
        }}
      />
      <svg viewBox="0 0 420 340" role="img" aria-label={label} className="w-full">
        {children}
      </svg>
    </div>
  );
}

const card = {
  fill: "var(--surface)",
  stroke: "var(--border)",
  strokeWidth: 1.5,
} as const;

/** The swipe deck: a stack of role cards with the top one tilted mid gesture. */
export function SwipeIllustration() {
  return (
    <Frame label="A stack of role cards being swiped, the top one tilted to the right">
      <g transform="translate(96 40) rotate(-7 114 130)">
        <rect width="228" height="260" rx="20" {...card} opacity="0.5" />
      </g>
      <g transform="translate(88 32) rotate(-3 114 130)">
        <rect width="228" height="260" rx="20" {...card} opacity="0.75" />
      </g>

      <g transform="translate(80 24) rotate(4 114 130)">
        <rect width="228" height="260" rx="20" {...card} />
        <rect width="228" height="76" rx="20" fill="var(--surface-2)" />
        <rect y="60" width="228" height="16" fill="var(--surface-2)" />

        <rect x="18" y="18" width="40" height="40" rx="12" fill="var(--brand)" />
        <rect x="68" y="24" width="96" height="9" rx="4.5" fill="var(--text)" opacity="0.8" />
        <rect x="68" y="41" width="64" height="7" rx="3.5" fill="var(--text-muted)" opacity="0.6" />

        <circle cx="196" cy="38" r="16" fill="none" stroke="var(--border)" strokeWidth="4" />
        <circle
          cx="196"
          cy="38"
          r="16"
          fill="none"
          stroke="var(--tone-money)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="100.5"
          strokeDashoffset="18"
          transform="rotate(-90 196 38)"
        />

        <rect x="18" y="96" width="58" height="20" rx="10" fill="var(--tone-match-soft)" />
        <rect x="82" y="96" width="70" height="20" rx="10" fill="var(--tone-trust-soft)" />
        <rect x="158" y="96" width="46" height="20" rx="10" fill="var(--tone-craft-soft)" />

        <rect x="18" y="132" width="192" height="7" rx="3.5" fill="var(--text-muted)" opacity="0.35" />
        <rect x="18" y="148" width="164" height="7" rx="3.5" fill="var(--text-muted)" opacity="0.35" />
        <rect x="18" y="164" width="132" height="7" rx="3.5" fill="var(--text-muted)" opacity="0.35" />

        <rect x="18" y="200" width="88" height="38" rx="19" fill="none" stroke="var(--border-strong)" strokeWidth="1.5" />
        <rect x="122" y="200" width="88" height="38" rx="19" fill="var(--accent)" />
        <path
          d="M166 212c-4-4-11-1-11 4 0 5 7 9 11 12 4-3 11-7 11-12 0-5-7-8-11-4Z"
          fill="#fff"
        />
      </g>

      {/* the interested stamp, as it appears mid drag */}
      <g transform="translate(268 62) rotate(12)">
        <rect width="112" height="34" rx="9" fill="none" stroke="var(--accent)" strokeWidth="2.5" />
        <rect x="16" y="13" width="80" height="8" rx="4" fill="var(--accent)" />
      </g>
    </Frame>
  );
}

/** The profile strength meter with its ranked list of missing fields. */
export function ProfileIllustration() {
  const rows = [
    { w: 150, t: "var(--tone-craft)" },
    { w: 118, t: "var(--tone-trust)" },
    { w: 92, t: "var(--tone-money)" },
  ];
  return (
    <Frame label="A profile strength meter at 88 percent with the remaining fields listed">
      <rect x="30" y="30" width="360" height="280" rx="22" {...card} />

      <rect x="56" y="58" width="120" height="10" rx="5" fill="var(--text)" opacity="0.8" />
      <text x="330" y="70" textAnchor="end" fontSize="30" fontWeight="700" fill="var(--tone-money)">
        88%
      </text>

      <rect x="56" y="92" width="278" height="12" rx="6" fill="var(--surface-2)" />
      <rect x="56" y="92" width="245" height="12" rx="6" fill="var(--tone-money)" />

      <rect x="56" y="132" width="150" height="8" rx="4" fill="var(--text-muted)" opacity="0.5" />

      {rows.map((r, i) => (
        <g key={i} transform={`translate(56 ${162 + i * 38})`}>
          <circle cx="9" cy="9" r="9" fill={r.t} opacity="0.16" />
          <path d="M5 9l3 3 6-6" stroke={r.t} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="30" y="4" width={r.w} height="9" rx="4.5" fill="var(--text)" opacity="0.55" />
          <rect x="248" y="4" width="30" height="9" rx="4.5" fill={r.t} opacity="0.3" />
        </g>
      ))}
    </Frame>
  );
}

/** The ranked queue: candidates ordered by score, one already liked you. */
export function QueueIllustration() {
  const rows = [
    { score: 96, tone: "var(--tone-money)", liked: true },
    { score: 84, tone: "var(--tone-money)", liked: false },
    { score: 71, tone: "var(--tone-trust)", liked: false },
    { score: 58, tone: "var(--tone-craft)", liked: false },
  ];
  return (
    <Frame label="A ranked candidate queue, strongest match first, one flagged as already interested">
      <rect x="20" y="24" width="380" height="292" rx="22" {...card} />
      <rect x="20" y="24" width="380" height="52" rx="22" fill="var(--surface-2)" />
      <rect x="20" y="60" width="380" height="16" fill="var(--surface-2)" />
      <rect x="44" y="44" width="112" height="10" rx="5" fill="var(--text)" opacity="0.75" />
      <rect x="300" y="42" width="76" height="22" rx="11" fill="var(--brand)" />

      {rows.map((r, i) => (
        <g key={i} transform={`translate(44 ${104 + i * 52})`}>
          <circle cx="16" cy="16" r="16" fill="var(--tone-trust-soft)" />
          <rect x="44" y="6" width={116 - i * 14} height="9" rx="4.5" fill="var(--text)" opacity="0.7" />
          <rect x="44" y="22" width={168 - i * 20} height="7" rx="3.5" fill="var(--text-muted)" opacity="0.45" />
          {r.liked ? (
            <g transform="translate(196 6)">
              <rect width="70" height="20" rx="10" fill="var(--tone-match-soft)" />
              <path
                d="M14 10c-2.4-2.4-6.6-.6-6.6 2.4 0 3 4.2 5.4 6.6 7.2"
                fill="none"
                stroke="var(--tone-match)"
                strokeWidth="0"
              />
              <circle cx="12" cy="10" r="3.4" fill="var(--tone-match)" />
              <rect x="22" y="6.5" width="38" height="7" rx="3.5" fill="var(--tone-match)" opacity="0.55" />
            </g>
          ) : null}
          <circle cx="292" cy="16" r="15" fill="none" stroke="var(--border)" strokeWidth="3.5" />
          <circle
            cx="292"
            cy="16"
            r="15"
            fill="none"
            stroke={r.tone}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray="94.2"
            strokeDashoffset={94.2 * (1 - r.score / 100)}
            transform="rotate(-90 292 16)"
          />
        </g>
      ))}
    </Frame>
  );
}

/** The match: two halves meeting, and the conversation it opens. */
export function MatchIllustration() {
  return (
    <Frame label="Two profiles matching, opening a conversation">
      <circle cx="150" cy="112" r="58" fill="var(--tone-match-soft)" />
      <circle cx="270" cy="112" r="58" fill="var(--tone-trust-soft)" />
      <g transform="translate(184 88)">
        <path
          d="M26 48C26 48 4 34 4 19 4 10.7 10.7 4 19 4c3.5 0 6.8 1.2 9.3 3.3C30.8 5.2 34.1 4 37.6 4 45.9 4 52.6 10.7 52.6 19 52.6 34 26 48 26 48Z"
          fill="var(--accent)"
        />
      </g>

      <g transform="translate(58 208)">
        <rect width="188" height="44" rx="16" fill="var(--surface-2)" />
        <rect x="18" y="14" width="120" height="7" rx="3.5" fill="var(--text-muted)" opacity="0.6" />
        <rect x="18" y="27" width="86" height="7" rx="3.5" fill="var(--text-muted)" opacity="0.4" />
      </g>
      <g transform="translate(178 264)">
        <rect width="186" height="44" rx="16" fill="var(--accent)" />
        <rect x="18" y="14" width="118" height="7" rx="3.5" fill="#fff" opacity="0.85" />
        <rect x="18" y="27" width="78" height="7" rx="3.5" fill="#fff" opacity="0.6" />
      </g>
    </Frame>
  );
}
