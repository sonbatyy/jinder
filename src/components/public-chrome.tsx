"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { clsx } from "clsx";
import { Logo } from "@/components/logo";

const LINKS = [
  { href: "/for-candidates", label: "For candidates" },
  { href: "/for-companies", label: "For companies" },
  { href: "/pricing", label: "Pricing" },
  { href: "/help", label: "Help centre" },
  { href: "/contact", label: "Contact" },
];

/**
 * Public header.
 *
 * Same behaviour as the Fitout header: sits transparent over the hero, turns
 * into a blurred bar once you scroll past it, links carry an underline that
 * grows out from the centre, and the mobile menu is a height animated drawer
 * that locks the page behind it.
 */
export function PublicNav({ signedInAs }: { signedInAs?: { href: string; label: string } }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // A menu left open across a navigation is a trap on mobile.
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

  const solid = scrolled || open;

  return (
    <header
      className={clsx(
        "sticky top-0 z-50 transition-[background-color,box-shadow,backdrop-filter] duration-200",
        solid
          ? "bg-[var(--bg)]/85 shadow-[0_1px_0_var(--border)] backdrop-blur-xl"
          : "bg-transparent",
      )}
    >
      <div className="mx-auto flex h-20 max-w-[1280px] items-center justify-between gap-8 px-6 md:px-8">
        <Link href="/" className="shrink-0" onClick={() => setOpen(false)}>
          <Logo />
        </Link>

        <ul className="hidden items-center gap-8 lg:flex">
          {LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={pathname === link.href ? "page" : undefined}
                className={clsx(
                  "nav-underline text-sm font-medium transition-colors",
                  pathname === link.href ? "text-text" : "text-muted hover:text-text",
                )}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        {/*
          Signed in people land here too, from the help and contact links inside
          the product. Showing them Log in and Sign up made the site look like
          it had signed them out, and left no way back.
        */}
        <div className="flex shrink-0 items-center gap-2">
          {signedInAs ? (
            <Link
              href={signedInAs.href}
              className="hidden rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-[var(--brand-text)] transition-colors hover:bg-brand-strong sm:block"
            >
              {signedInAs.label}
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden rounded-full px-4 py-2.5 text-sm font-medium text-muted transition-colors hover:text-text sm:block"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="hidden rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-[var(--brand-text)] transition-colors hover:bg-brand-strong sm:block"
              >
                Sign up
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className="flex size-10 items-center justify-center rounded-full text-text transition-colors hover:bg-surface-2 lg:hidden"
          >
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden>
              {open ? (
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              ) : (
                <path d="M3.5 7h17M3.5 12h17M3.5 17h17" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden border-t border-border bg-[var(--bg)] lg:hidden"
          >
            <ul className="flex flex-col px-6 py-2">
              {LINKS.map((link) => (
                <li key={link.href} className="border-b border-border last:border-0">
                  <Link
                    href={link.href}
                    className={clsx(
                      "block py-4 text-lg font-medium transition-colors",
                      pathname === link.href ? "text-[var(--brand-deep)]" : "text-muted hover:text-text",
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-2 px-6 pb-6 pt-2">
              {signedInAs ? (
                <Link
                  href={signedInAs.href}
                  className="w-full rounded-full bg-brand px-5 py-3.5 text-center text-sm font-semibold text-[var(--brand-text)]"
                >
                  {signedInAs.label}
                </Link>
              ) : (
                <>
                  <Link
                    href="/signup"
                    className="w-full rounded-full bg-brand px-5 py-3.5 text-center text-sm font-semibold text-[var(--brand-text)]"
                  >
                    Sign up
                  </Link>
                  <Link
                    href="/login"
                    className="w-full rounded-full border border-border-strong px-5 py-3.5 text-center text-sm font-semibold"
                  >
                    Log in
                  </Link>
                </>
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

const FOOTER: { heading: string; links: { href: string; label: string }[] }[] = [
  {
    heading: "Product",
    links: [
      { href: "/for-candidates", label: "For candidates" },
      { href: "/for-companies", label: "For companies" },
      { href: "/pricing", label: "Pricing" },
    ],
  },
  {
    heading: "Support",
    links: [
      { href: "/help", label: "Help centre" },
      { href: "/help#matching", label: "How matching works" },
      { href: "/help#privacy", label: "Privacy and your data" },
      { href: "/contact", label: "Contact us" },
    ],
  },
  {
    heading: "Account",
    links: [
      { href: "/signup", label: "Sign up" },
      { href: "/login", label: "Log in" },
    ],
  },
];

export function PublicFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto max-w-[1280px] px-6 py-14 md:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">
              Swipe based job matching. One profile for candidates, one account per open role for
              companies, and a conversation only when both sides say yes.
            </p>
          </div>

          {FOOTER.map((group) => (
            <div key={group.heading}>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-faint">
                {group.heading}
              </h2>
              <ul className="mt-3 space-y-2">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-muted hover:text-text">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <p className="mt-10 border-t border-border pt-6 text-xs leading-relaxed text-faint">
          Ordering on jinder is computed with AI and is advisory only. A human always makes the
          hiring decision, no candidate is ever rejected automatically, and you can export or delete
          your data at any time from your settings.
        </p>
      </div>
    </footer>
  );
}
