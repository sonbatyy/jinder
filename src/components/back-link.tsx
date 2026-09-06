import Link from "next/link";

/**
 * The way back out of a page you went into.
 *
 * Every detail page in the product sits one level under a list, and several of
 * them had no route back at all: the browser button was the only way, which is
 * fine until you arrived from a link. It names where it goes rather than
 * saying Back, so you know what you are returning to before you click it.
 */
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="-ml-1 mb-4 inline-flex items-center gap-1.5 rounded-lg px-1 py-1 text-sm font-medium text-muted transition-colors hover:text-text"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        aria-hidden
      >
        <path d="m14 6-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {label}
    </Link>
  );
}
