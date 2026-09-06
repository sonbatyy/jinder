import Link from "next/link";
import { Logo } from "@/components/logo";

/**
 * Signup and login sit on the pink surface, full bleed, rather than on a small
 * white card floating in the middle of a white page. The card was the only
 * thing on screen and it still looked like a fragment of something bigger.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-surface-2">
      <header className="px-6 py-5 sm:px-10">
        <Link href="/" className="inline-flex">
          <Logo />
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-6 pb-16 sm:px-10">
        <div className="w-full max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
