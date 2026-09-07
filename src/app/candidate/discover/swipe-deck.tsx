"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { formatSalary } from "@/lib/currencies";
import { AnimatePresence, motion, useMotionValue, useTransform } from "motion/react";
import { swipeRole, undoMySwipe } from "../actions";
import { MatchExplanation } from "@/components/match-explanation";
import { Alert, Badge, Button, Card, ScoreRing } from "@/components/ui";
import type { MatchScore } from "@/lib/matching/types";
import { Heart } from "@/components/heart";
import { MatchMoment } from "@/components/match-moment";

export type RoleCardData = {
  id: string;
  title: string;
  description: string;
  company: {
    name: string;
    logoUrl: string | null;
    description: string;
    culture: string;
    benefits: string[];
    verified: boolean;
    industry: string;
    sizeLabel: string;
  };
  location: string;
  remotePref: string;
  seniority: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  vertical: string | null;
  mustHaves: string[];
  niceToHaves: string[];
  score: MatchScore;
};

const SWIPE_THRESHOLD = 110;

export function SwipeDeck({ cards, canLike }: { cards: RoleCardData[]; canLike: boolean }) {
  /*
    Which roles have been decided, by id, not how far down an index has walked.
    Undoing puts a role back into the deck, so the list this renders changes
    underneath it, and an index then points at whatever happens to sit there
    rather than at the card that was taken back.
  */
  const [done, setDone] = useState<string[]>([]);
  const [exit, setExit] = useState<"RIGHT" | "LEFT" | null>(null);
  const [match, setMatch] = useState<{
    matchId: string;
    roleTitle: string;
    companyName: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [pending, startTransition] = useTransition();

  const remaining = cards.filter((c) => !done.includes(c.id));
  const current = remaining[0];
  const next = remaining[1];

  const commit = useCallback(
    (direction: "RIGHT" | "LEFT") => {
      if (!current || pending) return;
      if (direction === "RIGHT" && !canLike) {
        setError("Get your profile to 50% before you can express interest.");
        return;
      }
      setError(null);
      setExit(direction);
      const roleId = current.id;

      startTransition(async () => {
        const result = await swipeRole(roleId, direction);
        if (result && "error" in result && result.error) setError(result.error);
        else if (result && "matched" in result && result.matched)
          setMatch({
            matchId: result.matchId,
            roleTitle: result.roleTitle,
            companyName: result.companyName,
          });
        setDone((d) => [...d, roleId]);
        setExpanded(false);
        setExit(null);
      });
    },
    [canLike, current, pending],
  );

  const undo = () => {
    startTransition(async () => {
      const result = await undoMySwipe();
      if (result.ok) {
        setDone((d) => d.filter((id) => id !== result.roleId));
        setError(null);
      } else {
        setError(result.reason ?? "Nothing to undo.");
      }
    });
  };

  // Keyboard parity with the gesture, since the deck must work without a mouse.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && ["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;
      if (e.key === "ArrowRight") commit("RIGHT");
      if (e.key === "ArrowLeft") commit("LEFT");
      if (e.key.toLowerCase() === "u") undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [commit]);

  if (!current) {
    return (
      <Card className="p-8 text-center">
        {/*
          The error belongs here too. This branch returns before the alert the
          deck renders, so an undo that is refused, which is what happens once
          a swipe has already become a match, failed in complete silence.
        */}
        {error ? (
          <div className="mb-4 text-left">
            <Alert tone="danger">{error}</Alert>
          </div>
        ) : null}
        <p className="text-lg font-semibold">That&apos;s everyone for now</p>
        <p className="mt-1 text-sm text-muted">
          You&apos;ve been through every role that matches you today.
        </p>
        <div className="mt-4 flex justify-center gap-3">
          <Button tone="neutral" onClick={undo} disabled={pending} aria-label="Undo the last swipe">
            {pending ? "Undoing…" : "Undo last swipe"}
          </Button>
          <Link href="/candidate/matches" className="inline-flex items-center text-sm font-medium text-accent hover:underline">
            See your matches →
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <div>
      {error ? (
        <div className="mb-4">
          <Alert tone="danger">{error}</Alert>
        </div>
      ) : null}

      {/*
        The card that is leaving flies over the one underneath rather than
        being pulled out of the layout. popLayout did the latter, which made
        the next card jump up into the gap, and both cards faded, so the whole
        thing read as a flicker from the bottom of the screen rather than a
        swipe. Only the outgoing card is positioned absolutely, so an expanded
        card can still grow the page.
      */}
      <div className="relative" style={{ minHeight: expanded ? undefined : 560 }}>
        {next && !expanded ? (
          <div className="pointer-events-none absolute inset-x-3 top-3 -z-10">
            <Card className="h-[540px] opacity-60" aria-hidden />
          </div>
        ) : null}

        <AnimatePresence initial={false}>
          <SwipeCard
            key={current.id}
            card={current}
            expanded={expanded}
            onToggleExpand={() => setExpanded((v) => !v)}
            onCommit={commit}
            forcedExit={exit}
          />
        </AnimatePresence>
      </div>

      {/*
        Round controls under the deck, which is what a thumb expects from a
        card you swipe. They are also the fallback for anybody not dragging:
        every one of them has a keyboard route and a real label.
      */}
      <div className="mt-6 flex items-center justify-center gap-5">
        <button
          type="button"
          onClick={undo}
          disabled={pending}
          aria-label="Undo the last swipe"
          title="Undo (U)"
          className="swipe-control swipe-control-undo"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
            <path d="M3 10h11a5 5 0 0 1 0 10H9" strokeLinecap="round" strokeLinejoin="round" />
            <path d="m7 6-4 4 4 4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => commit("LEFT")}
          disabled={pending}
          aria-label="Pass on this role"
          title="Pass (left arrow)"
          className="swipe-control swipe-control-pass"
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => commit("RIGHT")}
          disabled={pending || !canLike}
          aria-label="Express interest in this role"
          title="Interested (right arrow)"
          className="swipe-control swipe-control-like"
        >
          <Heart size={30} />
        </button>
      </div>

      <div className="mt-3 flex items-center justify-center gap-5 text-xs font-medium text-faint">
        <span className="w-[60px] text-center">Undo</span>
        <span className="w-[60px] text-center">Pass</span>
        <span className="w-[72px] text-center text-accent">Interested</span>
      </div>
      <p className="mt-4 text-center text-xs text-faint">
        Drag the card, use ← / →, or press U to undo. {remaining.length} roles left.
      </p>

      {/* The same moment both sides get. Nothing else in here is celebrated. */}
      {match ? (
        <MatchMoment
          name={match.companyName}
          roleTitle={match.roleTitle}
          matchId={match.matchId}
          href={`/candidate/matches/${match.matchId}`}
          onClose={() => setMatch(null)}
        />
      ) : null}
    </div>
  );
}

function SwipeCard({
  card,
  expanded,
  onToggleExpand,
  onCommit,
  forcedExit,
}: {
  card: RoleCardData;
  expanded: boolean;
  onToggleExpand: () => void;
  onCommit: (direction: "RIGHT" | "LEFT") => void;
  forcedExit: "RIGHT" | "LEFT" | null;
}) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-260, 260], [-12, 12]);
  const likeOpacity = useTransform(x, [30, 130], [0, 1]);
  const passOpacity = useTransform(x, [-130, -30], [1, 0]);

  const salary = formatSalary(card.salaryMin, card.salaryMax, card.salaryCurrency);

  return (
    <motion.div
      className="no-select"
      drag={expanded ? false : "x"}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.7}
      onDragEnd={(_, info) => {
        if (info.offset.x > SWIPE_THRESHOLD) onCommit("RIGHT");
        else if (info.offset.x < -SWIPE_THRESHOLD) onCommit("LEFT");
      }}
      /*
        No fade either way. The card is simply there when it arrives and slides
        clean off the side when it goes, which is what a swipe looks like, and
        it cannot end up stuck at invisible if a frame stalls.
      */
      initial={{ scale: 0.98 }}
      animate={{ scale: 1 }}
      exit={{
        x: forcedExit === "LEFT" ? -620 : 620,
        rotate: forcedExit === "LEFT" ? -14 : 14,
        transition: { duration: 0.32, ease: [0.16, 1, 0.3, 1] },
      }}
      style={{ x, rotate, position: forcedExit ? "absolute" : "relative", inset: forcedExit ? 0 : undefined }}
    >
      <Card className="relative overflow-hidden">
        <motion.span
          style={{ opacity: likeOpacity }}
          className="pointer-events-none absolute right-5 top-5 z-10 rotate-12 rounded-lg border-2 border-[var(--accent)] px-3 py-1 text-sm font-bold uppercase tracking-wide text-[var(--accent)]"
        >
          Interested
        </motion.span>
        <motion.span
          style={{ opacity: passOpacity }}
          className="pointer-events-none absolute left-5 top-5 z-10 -rotate-12 rounded-lg border-2 border-[var(--danger)] px-3 py-1 text-sm font-bold uppercase tracking-wide text-[var(--danger)]"
        >
          Pass
        </motion.span>

        <div className="flex items-start gap-4 border-b border-border bg-surface-2 p-5">
          <CompanyMark name={card.company.name} logoUrl={card.company.logoUrl} />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-semibold tracking-tight">{card.title}</h2>
            <p className="truncate text-sm text-muted">
              {card.company.name}
              {card.company.verified ? <span className="ml-1 text-[var(--ok)]" title="Verified company">✓</span> : null}
              {card.location ? ` · ${card.location}` : ""} · {label(card.remotePref)}
            </p>
            <p className="mt-1 text-sm font-medium">{salary}</p>
          </div>
          <ScoreRing score={card.score.score} size={56} />
        </div>

        <div className="space-y-4 p-5">
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="accent">{label(card.seniority)}</Badge>
            {card.vertical ? <Badge>{card.vertical}</Badge> : null}
            {card.company.industry ? <Badge>{card.company.industry}</Badge> : null}
            {card.company.sizeLabel ? <Badge>{card.company.sizeLabel}</Badge> : null}
          </div>

          {card.description ? (
            <p className={expanded ? "text-sm leading-relaxed text-muted" : "line-clamp-3 text-sm leading-relaxed text-muted"}>
              {card.description}
            </p>
          ) : null}

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-faint">Must have</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {card.mustHaves.length ? (
                card.mustHaves.map((s) => <Badge key={s} tone="brand">{s}</Badge>)
              ) : (
                <span className="text-sm text-faint">Nothing mandatory</span>
              )}
            </div>
          </div>

          {card.niceToHaves.length ? (
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-faint">Nice to have</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {card.niceToHaves.slice(0, expanded ? 40 : 8).map((s) => (
                  <Badge key={s}>{s}</Badge>
                ))}
              </div>
            </div>
          ) : null}

          {expanded ? (
            <>
              <div className="rounded-xl bg-surface-2 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-faint">Why this score</p>
                <div className="mt-3">
                  <MatchExplanation score={card.score} />
                </div>
              </div>

              {card.company.description || card.company.culture || card.company.benefits.length ? (
                <div className="rounded-xl bg-surface-2 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-faint">
                    About {card.company.name}
                  </p>
                  {card.company.description ? (
                    <p className="mt-2 text-sm leading-relaxed text-muted">{card.company.description}</p>
                  ) : null}
                  {card.company.culture ? (
                    <p className="mt-2 text-sm leading-relaxed text-muted">{card.company.culture}</p>
                  ) : null}
                  {card.company.benefits.length ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {card.company.benefits.map((b) => (
                        <Badge key={b} tone="ok">{b}</Badge>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </>
          ) : null}

          <button
            type="button"
            onClick={onToggleExpand}
            className="w-full rounded-xl border border-border py-2 text-sm font-medium text-muted transition-colors hover:bg-surface-2 hover:text-text"
          >
            {/* Nobody has matched anybody yet here, which is what made the old
                wording confusing: this is why the role is in your deck. */}
            {expanded ? "Show less" : "Why this role fits you · about the company"}
          </button>
        </div>
      </Card>
    </motion.div>
  );
}

function CompanyMark({ name, logoUrl }: { name: string; logoUrl: string | null }) {
  if (logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={logoUrl} alt="" className="size-14 shrink-0 rounded-2xl object-cover" />;
  }
  return (
    <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-lg font-semibold text-accent">
      {name.slice(0, 2).toUpperCase()}
    </span>
  );
}

function label(value: string) {
  return value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, " ");
}
