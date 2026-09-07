import type { Metadata } from "next";
import { PublicFooter, PublicNav } from "@/components/public-chrome";
import { appHome } from "@/lib/app-home";
import { MarketingHero, Section, WashBand } from "@/components/marketing";
import { GuideCards } from "@/components/guide-cards";
import { GUIDES } from "./guides";
import { ButtonLink } from "@/components/ui";
import { FAQ } from "./faq-data";
import { HelpBrowser } from "./help-browser";

export const metadata: Metadata = {
  title: "Help centre",
  description:
    "Answers about matching, scores, confidential mode, team permissions, billing and your data.",
};

export default async function HelpPage() {
  const signedInAs = await appHome();

  const total = FAQ.reduce((n, c) => n + c.entries.length, 0);

  return (
    <div className="flex min-h-screen flex-col">
      <PublicNav signedInAs={signedInAs ?? undefined} />
      <main className="flex-1">
        <MarketingHero
          compact
          eyebrow="Help centre"
          title="How can we help?"
          lede={`${total} answers on matching, privacy, teams, billing and safety.`}
        >
          <ButtonLink href="/contact" tone="neutral" size="lg">
            Contact us instead
          </ButtonLink>
        </MarketingHero>

        <Section
          title="Step by step guides"
          lede="How to actually do the thing, in order. Tap a guide to open its steps."
          tight
          flush
        >
          <GuideCards guides={GUIDES} />
        </Section>

        <section className="px-6 pb-[clamp(48px,7vw,88px)] pt-[clamp(48px,6vw,80px)] md:px-8">
          <div className="mx-auto max-w-[1280px]">
            <HelpBrowser categories={FAQ} />
          </div>
        </section>

        <WashBand
          title="Still stuck?"
          body="Tell us what you were trying to do and what happened instead. Safety concerns jump the queue."
          action={
            <ButtonLink href="/contact" size="lg" tone="neutral" className="bg-white text-accent">
              Talk to a person
            </ButtonLink>
          }
        />
      </main>
      <PublicFooter />
    </div>
  );
}
