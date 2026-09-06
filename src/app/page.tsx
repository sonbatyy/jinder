import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { Badge, ButtonLink, Card, ScoreRing } from "@/components/ui";
import { PublicFooter, PublicNav } from "@/components/public-chrome";
import { appHome } from "@/lib/app-home";

export default async function LandingPage() {
  const signedInAs = await appHome();

  const session = await getSession();
  if (session)
    redirect(
      session.type === "CANDIDATE"
        ? "/candidate/discover"
        : session.type === "ADMIN"
          ? "/admin"
          : "/company/browse",
    );

  return (
    <div className="flex min-h-screen flex-col">
      <PublicNav signedInAs={signedInAs ?? undefined} />

      <main className="flex-1">
        <section className="mx-auto grid max-w-[1280px] items-center gap-12 px-6 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <div>
            <Badge tone="brand">Quality over quantity</Badge>
            <h1 className="mt-4 text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
              Swipe your way to the right hire.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
              Candidates build one rich professional profile. Every open position gets its own account
              and sees only the people who actually fit it, ranked, explained, and always overridable.
              Mutual interest opens a chat.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/for-candidates" size="lg">
                I am looking for a job
              </ButtonLink>
              <ButtonLink href="/for-companies" tone="neutral" size="lg">
                I am hiring
              </ButtonLink>
            </div>
            <p className="mt-4 text-xs text-faint">
              Free forever for candidates. Companies start on a three seat plan.
            </p>
          </div>

          <HeroCard />
        </section>

        <section className="border-y border-border">
          <div className="mx-auto grid max-w-[1280px] gap-8 px-6 py-16 md:grid-cols-3">
            {[
              {
                href: "/for-companies",
                title: "A role account per position",
                body: "Not one company inbox for everything. Each open role gets its own queue, its own requirements, and its own shortlist, so a ServiceNow developer never lands in the PM pile.",
              },
              {
                href: "/for-companies",
                title: "Ranked, and it shows its work",
                body: "Every candidate carries a match score with the matched skills and the gaps spelled out. Sort it your way, ignore it, or see everyone. Nobody is ever rejected automatically.",
              },
              {
                href: "/for-candidates",
                title: "Look while employed",
                body: "Confidential mode hides a candidate's name, photo and current employer until there's a mutual match. Skills and history stay visible so matching still works.",
              },
            ].map((f) => (
              <div key={f.title}>
                <h2 className="text-base font-semibold tracking-tight">{f.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">{f.body}</p>
                <Link
                  href={f.href}
                  className="mt-3 inline-block text-sm font-medium text-brand hover:underline"
                >
                  Read more
                </Link>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-[1280px] px-6 py-16">
          <h2 className="text-2xl font-semibold tracking-tight">How it works</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-4">
            {[
              { n: "01", t: "Build the profile", d: "Upload a CV and the profile fills itself in. Review, edit, and watch the strength meter climb." },
              { n: "02", t: "Swipe both ways", d: "Candidates swipe on roles. Recruiters work a ranked queue per role. Undo is one tap away." },
              { n: "03", t: "Match opens chat", d: "Mutual interest unlocks a conversation inside jinder. No cold outreach, no ghost inboxes." },
              { n: "04", t: "Escalate", d: "Propose a video call or an in person meeting straight from the chat, and mark it done when you have decided." },
            ].map((s) => (
              <li key={s.n}>
                <Card className="h-full p-5">
                  <span className="font-mono text-xs text-brand">{s.n}</span>
                  <h3 className="mt-2 font-semibold">{s.t}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{s.d}</p>
                </Card>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto max-w-[1280px] px-6 pb-20">
          <Card className="flex flex-wrap items-center justify-between gap-6 p-8">
            <div>
              <h2 className="text-xl font-semibold tracking-tight">Ready to see your queue?</h2>
              <p className="mt-1 text-sm text-muted">
                Create an account in under a minute. Demo data included.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href="/signup" size="lg">
                Create your account
              </ButtonLink>
              <ButtonLink href="/help" tone="neutral" size="lg">
                Read the help centre
              </ButtonLink>
            </div>
          </Card>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

function HeroCard() {
  return (
    <div className="relative mx-auto w-full max-w-sm">
      <Card className="absolute inset-x-6 -top-3 h-full rotate-[-4deg] opacity-40" aria-hidden />
      <Card className="absolute inset-x-3 -top-1.5 h-full rotate-[2deg] opacity-70" aria-hidden />
      <Card className="relative overflow-hidden p-0">
        <div className="flex items-start gap-4 border-b border-border bg-surface-2 p-5">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-accent-soft text-lg font-semibold text-accent">
            NW
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-semibold">Senior Product Manager</h3>
            <p className="truncate text-sm text-muted">Northwind · Paris · Hybrid</p>
            <p className="mt-1 text-sm font-medium">€75k to €95k</p>
          </div>
          <ScoreRing score={87} />
        </div>
        <div className="space-y-3 p-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-faint">Why you match</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {["Product Management", "Roadmapping", "A/B Testing", "SQL"].map((s) => (
                <Badge key={s} tone="ok">
                  ✓ {s}
                </Badge>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-faint">Gaps</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge tone="warn">Product Analytics</Badge>
            </div>
          </div>
        </div>
        <div className="flex gap-3 border-t border-border p-4">
          <div className="flex h-11 flex-1 items-center justify-center rounded-xl border border-border-strong text-sm font-medium text-muted">
            Pass
          </div>
          <div className="flex h-11 flex-1 items-center justify-center rounded-xl bg-[var(--accent)] text-sm font-medium text-white">
            Interested
          </div>
        </div>
      </Card>
    </div>
  );
}

