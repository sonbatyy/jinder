"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Heart } from "@/components/heart";

/**
 * The one moment in the product worth celebrating.
 *
 * Both sides said yes, which is the only thing here that opens a conversation,
 * and it used to be announced by a green line of text above a list. It is a
 * full overlay now, on the signature wash, with the two names on it.
 *
 * It slides and scales rather than fading. A stalled animation frame, which a
 * backgrounded tab is enough to cause, would leave a fade stuck at invisible
 * over a page you can no longer click.
 */
export function MatchMoment({
  name,
  roleTitle,
  matchId,
  href,
  onClose,
}: {
  name: string;
  roleTitle?: string;
  matchId: string;
  /** Where the conversation lives, which differs by side. */
  href: string;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgb(51_43_47_/_0.55)] p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`It is a match with ${name}`}
    >
      <motion.div
        initial={{ y: 28, scale: 0.94 }}
        animate={{ y: 0, scale: 1 }}
        transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="wash w-full max-w-md overflow-hidden rounded-3xl p-8 text-center shadow-[var(--shadow-pop)]"
      >
        <motion.span
          initial={{ scale: 0.5, rotate: -12 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ delay: 0.08, duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto grid size-20 place-items-center rounded-full bg-white/15"
        >
          <Heart size={44} />
        </motion.span>

        <p className="display mt-5 text-4xl leading-none">It is a match</p>
        <p className="mt-3 text-white/85">
          You and <span className="font-semibold text-white">{name}</span> both said yes
          {roleTitle ? (
            <>
              {" "}
              on <span className="font-semibold text-white">{roleTitle}</span>
            </>
          ) : null}
          . The chat is open.
        </p>

        <div className="mt-7 flex flex-col gap-2.5">
          <Link
            href={href}
            className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-accent transition-transform hover:-translate-y-0.5"
          >
            Say something
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-5 py-3 text-sm font-semibold text-white/80 transition-colors hover:text-white"
          >
            Keep looking
          </button>
        </div>

        <p className="sr-only">Match {matchId}</p>
      </motion.div>
    </div>
  );
}
