"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";

const TABS = [
  { href: "/company/settings", label: "Profile" },
  { href: "/company/team", label: "Team" },
  { href: "/company/billing", label: "Billing" },
  { href: "/company/analytics", label: "Analytics" },
  { href: "/company", label: "Overview" },
];

/**
 * Secondary nav for the set up once corners of the product. These used to sit
 * in the main bar and made it eight items long, which buried the three things
 * a recruiter actually does every day.
 */
export function CompanySubnav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Company settings"
      className="mb-8 flex gap-1 overflow-x-auto rounded-full border border-border bg-surface p-1"
    >
      {TABS.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={clsx(
              "shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors",
              active ? "bg-brand text-[var(--brand-text)]" : "text-muted hover:text-text",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
