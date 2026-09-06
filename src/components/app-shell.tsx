import Link from "next/link";
import { Logo } from "@/components/logo";
import { NavLink } from "@/components/nav-link";
import { NotificationBell } from "@/components/notification-bell";
import { MobileNav } from "@/components/mobile-nav";
import { logOut } from "@/app/(auth)/actions";

export type NavItem = { href: string; label: string; badge?: number };

/**
 * Signed in chrome. Same 80px bar, same underline gesture and same pill
 * controls as the public header, so moving from the marketing site into the
 * product does not feel like changing companies.
 */
export function AppShell({
  nav,
  userLabel,
  userSub,
  userTag,
  unread,
  children,
}: {
  nav: NavItem[];
  userLabel: string;
  userSub?: string;
  /** A short pill beside the name, for a state that is true on every page. */
  userTag?: React.ReactNode;
  unread: number;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-border bg-[var(--bg)]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-[1280px] items-center gap-6 px-6 md:px-8">
          <Link href="/" className="shrink-0">
            <Logo />
          </Link>

          <nav className="hidden flex-1 items-center gap-7 md:flex">
            {nav.map((item) => (
              <NavLink key={item.href} href={item.href} badge={item.badge}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-1.5">
              <NotificationBell initialUnread={unread} />

            {/*
              Boost is a paid thing you can forget you are paying for, so it
              says so in the one place that is on every page.
            */}
            {userTag ? (
              <span className="hidden rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent lg:inline-block">
                {userTag}
              </span>
            ) : null}

            <div className="hidden pl-1 text-right lg:block">
              <p className="max-w-[13rem] truncate text-sm font-semibold leading-tight">
                {userLabel}
              </p>
              {userSub ? <p className="truncate text-xs text-faint">{userSub}</p> : null}
            </div>

            <form action={logOut} className="hidden sm:block">
              <button
                type="submit"
                className="rounded-full px-4 py-2.5 text-sm font-medium text-muted transition-colors hover:bg-surface-2 hover:text-text"
              >
                Log out
              </button>
            </form>

            <MobileNav nav={nav} userLabel={userLabel} userSub={userSub} />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-8 md:px-8">{children}</main>
    </div>
  );
}
