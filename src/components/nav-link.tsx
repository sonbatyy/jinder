"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";

export function NavLink({
  href,
  children,
  badge,
}: {
  href: string;
  children: React.ReactNode;
  badge?: number;
}) {
  const pathname = usePathname();
  // Exact match for section roots, prefix match for their children.
  const isRoot = href === "/company" || href === "/candidate" || href === "/admin";
  const active = isRoot ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={clsx(
        "nav-underline inline-flex shrink-0 items-center gap-1.5 text-sm font-medium transition-colors",
        active ? "text-text" : "text-muted hover:text-text",
      )}
    >
      {children}
      {badge ? (
        <span className="rounded-full bg-[var(--accent)] px-1.5 py-px text-[10px] font-semibold text-white">
          {badge > 99 ? "99+" : badge}
        </span>
      ) : null}
    </Link>
  );
}
