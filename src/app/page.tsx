import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { Badge, ButtonLink, Card, ScoreRing } from "@/components/ui";
import { PublicFooter, PublicNav } from "@/components/public-chrome";
import { BothSidesIllustration, QueueNotInboxIllustration } from "@/components/illustrations";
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
        {/*
          The landing page says one thing, loudly, and then gets out of the way.
          It used to carry three feature paragraphs, a four step walkthrough and
          a closing pitch, which is a page nobody finishes: everything on it was
          true and none of it was the point. The point is the card.
        */}
        <section className="mx-auto grid max-w-[1280px] items-center gap-14 px-6 py-20 lg:grid-cols-[1fr_0.85fr] lg:py-28">
          <div>
            <Badge tone="brand">Nobody applies here</Badge>
            {/* Caps read larger than lower case, so the sizes step down a notch. */}
            <h1 className="display mt-5 max-w-[14ch] text-[clamp(2.6rem,6vw,4.5rem)] leading-[0.95]">
              Swipe your way to the right hire
            </h1>
            <p className="mt-6 max-w-lg text-xl leading-relaxed text-muted">
              Both sides say yes, or nothing happens. That is the whole product.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink href="/signup" size="lg">
                I am looking for a job
              </ButtonLink>
              <ButtonLink href="/for-companies" tone="neutral" size="lg">
                I am hiring
              </ButtonLink>
            </div>
            <p className="mt-4 text-sm text-faint">
              Free for candidates, always. Free for one job on the company side.
            </p>
          </div>

          <HeroCard />
        </section>

        {/*
          The one band on the page that is not white. A page of pale surfaces
          has nothing to stop a scroll, and three numbers on a saturated
          ground is the cheapest way to buy that stop.
        */}
        <section className="wash">
          <div className="mx-auto grid max-w-[1280px] gap-10 px-6 py-20 sm:grid-cols-3">
            {[
              { big: "0", small: "applications written, either side" },
              { big: "1", small: "queue per job, never one shared inbox" },
              { big: "100", small: "points of score, every one of them explained" },
            ].map((s) => (
              <div key={s.small}>
                <p className="display text-6xl leading-none">{s.big}</p>
                <p className="mt-3 max-w-[18rem] text-sm leading-relaxed text-white/80">{s.small}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-[1280px] px-6 py-20">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="display text-3xl leading-[1.05] sm:text-4xl">
                A job is a queue.
                <br />
                <span className="text-muted">Not an inbox</span>
              </h2>
              <p className="mt-5 text-lg leading-relaxed text-muted">
                Every open position gets its own account and sees only the people who fit it,
                ranked, with the reasoning shown. A ServiceNow developer never lands in the product
                manager pile, and nobody is ever turned down by a machine.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink href="/for-candidates" tone="neutral">
                  I want a job
                </ButtonLink>
                <ButtonLink href="/for-companies" tone="neutral">
                  I want to hire
                </ButtonLink>
              </div>
            </div>

            <QueueNotInboxIllustration className="w-full max-w-lg lg:justify-self-end" />
          </div>
        </section>

        <section className="mx-auto max-w-[1280px] px-6 pb-24">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            <BothSidesIllustration className="w-full max-w-lg" />
            <div>
              <h2 className="display text-3xl leading-[1.05] sm:text-4xl">
                A yes on its own
                <br />
                <span className="text-muted">does nothing</span>
              </h2>
              <p className="mt-5 text-lg leading-relaxed text-muted">
                Swipe on whatever you like. Nothing is sent, nobody is told, and no inbox fills up.
                The moment the other side swipes back, the chat opens and you are talking to a
                person who already wants to talk to you.
              </p>
              <div className="mt-8">
                <ButtonLink href="/signup" size="lg">
                  Start swiping
                </ButtonLink>
              </div>
            </div>
          </div>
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

