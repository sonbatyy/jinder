"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import { useRealtime } from "@/components/use-realtime";

type Notification = {
  id: string;
  type: string;
  title: string;
  body: string;
  href: string | null;
  read: boolean;
  createdAt: string;
};

const TYPE_TONE: Record<string, string> = {
  NEW_MATCH: "bg-[var(--tone-match-soft)] text-[var(--tone-match)]",
  NEW_MESSAGE: "bg-[var(--tone-trust-soft)] text-[var(--tone-trust)]",
  VIEWED_BY_EMPLOYER: "bg-[var(--tone-craft-soft)] text-[var(--tone-craft)]",
  INTERVIEW_SCHEDULED: "bg-[var(--tone-money-soft)] text-[var(--tone-money)]",
  REFERRAL_REWARD: "bg-[var(--tone-money-soft)] text-[var(--tone-money)]",
};

function ago(iso: string) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

/**
 * Live notification bell with a panel you can actually open.
 *
 * The badge tracks unread over the SSE stream; opening the panel fetches the
 * list and marks everything read, so the count reflects what you have seen
 * rather than what merely arrived.
 */
export function NotificationBell({ initialUnread }: { initialUnread: number }) {
  const [unread, setUnread] = useState(initialUnread);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[] | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => setUnread(initialUnread), [initialUnread]);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications");
      if (!res.ok) return;
      const data = await res.json();
      setItems(data.notifications);
    } catch {
      /* offline, keep whatever we had */
    }
  }, []);

  useRealtime((event) => {
    if (event.kind === "notification") {
      setUnread((n) => n + 1);
      if (open) void load();
    }
    if (event.kind === "match") setToast(`New match: ${event.roleTitle} at ${event.companyName}`);
    router.refresh();
  });

  // Close on outside click and on escape, the way a menu should.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (!next) return;
    await load();
    if (unread > 0) {
      setUnread(0);
      await fetch("/api/notifications", { method: "POST" }).catch(() => {});
    }
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={unread > 0 ? `${unread} unread notifications` : "Notifications"}
        className="relative grid size-10 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-text"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M13.7 21a2 2 0 0 1-3.4 0" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {unread > 0 ? (
          <span className="absolute right-1 top-1 min-w-4 rounded-full bg-[var(--accent)] px-1 text-[10px] font-semibold leading-4 text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="menu"
          // Inline rather than an arbitrary Tailwind class: calc() inside one
          // needs underscores for its spaces, and getting that subtly wrong
          // silently collapses the panel to nothing.
          // minWidth is a floor: a viewport width of zero (a hidden tab, a
          // headless capture) would otherwise collapse the calc to nothing.
          style={{ width: "26rem", minWidth: "18rem", maxWidth: "calc(100vw - 2rem)" }}
          className="absolute end-0 z-50 mt-2 overflow-hidden rounded-2xl border border-border bg-surface shadow-[var(--shadow-pop)]"
        >
          <p className="border-b border-border bg-surface-2 px-5 py-4 font-semibold">Notifications</p>

          {items === null ? (
            <p className="px-5 py-10 text-center text-sm text-muted">Loading…</p>
          ) : items.length === 0 ? (
            <p className="px-5 py-12 text-center text-sm leading-relaxed text-muted">
              Nothing yet. Matches, messages and interviews land here.
            </p>
          ) : (
            <ul className="scroll-thin max-h-[26rem] divide-y divide-[var(--border)] overflow-y-auto">
              {items.map((n) => {
                const inner = (
                  <div className="flex gap-3.5 px-5 py-4">
                    <span
                      aria-hidden
                      className={clsx(
                        "mt-1.5 size-3 shrink-0 rounded-full",
                        TYPE_TONE[n.type] ?? "bg-surface-2",
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold leading-snug">{n.title}</p>
                      {n.body ? (
                        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">{n.body}</p>
                      ) : null}
                      <p className="mt-1.5 text-xs text-faint">{ago(n.createdAt)}</p>
                    </div>
                  </div>
                );
                return (
                  <li key={n.id} className={n.read ? undefined : "bg-surface-2/60"}>
                    {n.href ? (
                      <Link href={n.href} onClick={() => setOpen(false)} className="block hover:bg-surface-2">
                        {inner}
                      </Link>
                    ) : (
                      inner
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}

      {toast ? (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white shadow-[var(--shadow-pop)]"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
