import type { Metadata } from "next";
import { PublicFooter, PublicNav } from "@/components/public-chrome";
import { appHome } from "@/lib/app-home";
import { InlineLink, MarketingHero, Section, WashBand } from "@/components/marketing";
import { Badge, ButtonLink, Card } from "@/components/ui";
import { ExpandingCards } from "@/components/expanding-cards";
import { CANDIDATE_BOOST_PRICE, PLANS } from "@/lib/plans";
import { flags } from "@/lib/flags";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Monthly plans by the seat for hiring teams. Free forever for candidates.",
};

export default async function PricingPage() {
  const signedInAs = await appHome();

  return (
    <div className="flex min-h-screen flex-col">
      <PublicNav signedInAs={signedInAs ?? undefined} />
      <main className="flex-1">
        <MarketingHero
          compact
          eyebrow="Pricing"
          title="Free on one role. Paid when you need more."
          lede="Start free on one open role. Candidates never pay to be matched, and no plan makes a candidate rank higher for you."
        >
          <ButtonLink href="/signup" size="lg">
            Get started
          </ButtonLink>
        </MarketingHero>

        <Section
          title="For hiring teams"
          lede="Start free on one role. Scale on the two things that actually change: how many roles you are running, and how many people need a seat. Tap a plan to see what it gets you."
          flush
        >
          <ExpandingCards
            cards={PLANS.map((plan) => ({
              id: plan.id,
              name: plan.name,
              price: plan.priceMonthly === 0 ? "Free" : `€${plan.priceMonthly}`,
              priceNote: plan.priceMonthly === 0 ? "no card needed" : "per month",
              tagline: plan.tagline,
              bestFor: plan.bestFor,
              detail: plan.detail,
              features: plan.features,
              highlight: plan.highlight,
              href: "/signup",
              cta: plan.priceMonthly === 0 ? "Start free" : `Start with ${plan.name}`,
            }))}
          />
        </Section>

        <Section title="For candidates" tight>
          <div className="grid gap-5 sm:grid-cols-2 lg:max-w-3xl" data-reveal-stagger>
            <Card className="lift p-6">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Free</h3>
                <Badge tone="money">always</Badge>
              </div>
              <p className="mt-4 text-3xl font-semibold tracking-tight">€0</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Profile, matching, chat, confidential mode, export and deletion. Forever.
              </p>
            </Card>
            <Card className="lift p-6">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Boost</h3>
                <Badge tone="accent">optional</Badge>
              </div>
              <p className="mt-4 text-3xl font-semibold tracking-tight">
                €{CANDIDATE_BOOST_PRICE}
                <span className="text-base font-normal text-muted"> / month</span>
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {flags.candidateBoost
                  ? "Search for up to five job titles at once instead of one, so you reach far more roles. Your likes also sit at the top of the recruiter's queue."
                  : "Switched off in this deployment. Everybody is queued on merit alone."}
              </p>
            </Card>
          </div>
        </Section>

        <Section title="Credits, plainly" tight>
          <p className="max-w-2xl leading-relaxed text-muted">
            Common profiles cost nothing beyond your subscription. Scarce ones, the rare stack or the
            certification almost nobody holds, cost 2 to 3 credits to surface and contact. You always
            see the cost before you spend it, and everyone stays visible either way. More in the{" "}
            <InlineLink href="/help">help centre</InlineLink>.
          </p>
        </Section>

        <WashBand
          stats={[
            { big: "€0", small: "for candidates, on every plan, forever" },
            { big: "1", small: "job free, with no card and no expiry date" },
            { big: "0", small: "plans that make a candidate rank higher for you" },
          ]}
          title="Start on any of them"
          body="Change plan or seat count from the billing page whenever you need to."
          action={
            <ButtonLink href="/signup" size="lg" tone="neutral" className="bg-white text-accent">
              Create your account
            </ButtonLink>
          }
        />
      </main>
      <PublicFooter />
    </div>
  );
}
