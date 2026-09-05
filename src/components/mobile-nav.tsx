"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { clsx } from "clsx";
import { logOut } from "@/app/(auth)/actions";
import type { NavItem } from "@/components/app-shell";

/** The signed in drawer, matching the public header's motion and scroll lock. */
export function MobileNav({
  nav,
  userLabel,
  userSub,
}: {
  nav: NavItem[];
  userLabel: string;
  userSub?: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        className="flex size-10 items-center justify-center rounded-full text-text transition-colors hover:bg-surface-2 md:hidden"
      >
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden>
          {open ? (
            <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
          ) : (
            <path d="M3.5 7h17M3.5 12h17M3.5 17h17" strokeLinecap="round" />
          )}
        </svg>
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-x-0 top-20 overflow-hidden border-y border-border bg-[var(--bg)] md:hidden"
          >
            <div className="border-b border-border px-6 py-4">
              <p className="font-semibold">{userLabel}</p>
              {userSub ? <p className="text-xs text-faint">{userSub}</p> : null}
            </div>
            <ul className="flex flex-col px-6 py-1">
              {nav.map((item) => (
                <li key={item.href} className="border-b border-border last:border-0">
                  <Link
                    href={item.href}
                    className={clsx(
                      "flex items-center justify-between py-4 text-lg font-medium transition-colors",
                      pathname === item.href ? "text-[var(--brand-deep)]" : "text-muted hover:text-text",
                    )}
                  >
                    {item.label}
                    {item.badge ? (
                      <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-xs font-semibold text-white">
                        {item.badge}
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="px-6 pb-6 pt-3">
              <form action={logOut}>
                <button
                  type="submit"
                  className="w-full rounded-full border border-border-strong px-5 py-3.5 text-sm font-semibold"
                >
                  Log out
                </button>
              </form>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
