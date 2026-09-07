import type { Metadata } from "next";
import { PublicFooter, PublicNav } from "@/components/public-chrome";
import { appHome } from "@/lib/app-home";
import {
  WashBand,
  Eyebrow,
  FeatureRow,
  InlineLink,
  MarketingHero,
  PromiseList,
  Section,
} from "@/components/marketing";
import {
  MatchIllustration,
  ProfileIllustration,
  SwipeIllustration,
} from "@/components/illustrations";
import { Badge, ButtonLink, Card } from "@/components/ui";
import { MetroMap } from "@/components/metro-map";
import { CANDIDATE_BOOST_PRICE } from "@/lib/plans";
import { flags } from "@/lib/flags";
import { MIN_STRENGTH_TO_MATCH } from "@/lib/profile-strength";

export const metadata: Metadata = {
  title: "For candidates",
  description:
    "One profile, only the roles that fit you, and a conversation only when both sides say yes.",
};

const METRO_LINES = [
  {
    label: "As a candidate",
    tone: "craft" as const,
    stations: [
      { title: "Create your account", body: "A username, an email and a password. Two minutes." },
      { title: "Fill in your profile", body: "Attach your CV, add your skills and history, link your LinkedIn." },
      { title: "Get match ready", body: "The strength meter shows the shortest route past the threshold." },
      { title: "Swipe", body: "Roles that fit appear with a score and an explanation." },
    ],
  },
  {
    label: "As a company",
    tone: "trust" as const,
    stations: [
      { title: "Create the company account", body: "Your work email sets the domain we verify against." },
      { title: "Write one role", body: "Must haves, nice to haves, seniority, location and a salary band." },
      { title: "Work the queue", body: "Candidates who clear the bar, ranked, each score open to inspection." },
      { title: "Swipe", body: "Interested, pass with a reason, or shortlist for later." },
    ],
  },
] as const;


export default async function ForCandidatesPage() {
  const signedInAs = await appHome();

  return (
    <div className="flex min-h-screen flex-col">
      <PublicNav signedInAs={signedInAs ?? undefined} />
      <main className="flex-1">
        <MarketingHero
          eyebrow="For candidates"
          tone="match"
          title="Write your profile once. Never fill in another application form."
          lede="You are not an applicant here, you are one half of a match. Companies only reach you once you have both said yes."
        >
          <ButtonLink href="/signup" size="lg">
            Create your free profile
          </ButtonLink>
          <ButtonLink href="/help" tone="neutral" size="lg">
            Read the help centre
          </ButtonLink>
        </MarketingHero>

        <FeatureRow
          eyebrow="Your profile"
          tone="craft"
          title="Write it once, properly."
          body="Your skills, your history, your languages and your links, in your own words. Nothing on your card was guessed by a machine, and your CV stays attached as the file you uploaded, shared with a company only once you have matched."
          bullets={[
            "A strength meter that ranks what is still missing by how much it is worth",
            `Reach ${MIN_STRENGTH_TO_MATCH} percent and you start appearing in recruiter queues`,
            "One profile to maintain, for every company on the platform",
          ]}
          visual={<ProfileIllustration />}
        />

        <FeatureRow
          eyebrow="Discover"
          tone="match"
          title="Only the roles that actually fit you."
          body="Not a job board. Each card is a position whose requirements line up with what you have and what you said you want, carrying a score you can open to see exactly why it reached you."
          bullets={[
            "Swipe right for interested, left to pass, undo whenever you misfire",
            "Nothing is sent when you swipe right, so being curious costs you nothing",
            "Confidential mode hides your name, photo and employer while you look",
          ]}
          reverse
          visual={<SwipeIllustration />}
        />

        <FeatureRow
          eyebrow="The match"
          tone="trust"
          title="A conversation, only when you both say yes."
          body="No cold outreach and no inbox to dig through. The moment a company likes you back, a chat opens between you, and from there they can propose a call or a meeting that you accept or decline."
          bullets={[
            "They cannot see that you liked them unless they liked you back",
            "Interviews are proposed with a time and a place, right inside the chat",
            "Everything hidden by confidential mode is revealed at this point, and not before",
          ]}
          visual={<MatchIllustration />}
        />

        <Section title="Both journeys, one map" lede="Your line and theirs run in parallel. Neither side can reach the other until both arrive at the same stop.">
          <MetroMap
            lines={[...METRO_LINES] as never}
            interchange={{
              title: "It is a match",
              body: "Only when both lines arrive does a conversation open. From there the company can propose a call or a meeting, and you accept or decline.",
            }}
          />
        </Section>

        <Section
          title="What we will never do"
          lede="The short version. The long version is in the help centre."
        >
          <div data-reveal>
            <PromiseList
              items={[
                "Sell your profile or share it outside a company you matched with",
                "Tell a company you liked them unless they liked you back",
                "Let an algorithm reject you: scores order a queue, humans decide",
                "Quote your exact salary figure back to a recruiter",
                "Reveal your identity in confidential mode before a match",
                "Charge you to be matched, now or later",
              ]}
            />
            <p className="mt-8 max-w-2xl text-sm leading-relaxed text-muted">
              You can export everything we hold as a single file, or delete your account, from your
              own settings at any time. More in the{" "}
              <InlineLink href="/help">help centre</InlineLink>.
            </p>
          </div>
        </Section>

        <Section title="What it costs" tight>
          <div className="grid gap-5 sm:grid-cols-2 lg:max-w-3xl" data-reveal-stagger>
            <Card className="lift p-6">
              <div className="flex items-center justify-between">
                <Eyebrow tone="money">Free</Eyebrow>
                <Badge tone="money">always</Badge>
              </div>
              <p className="mt-4 text-3xl font-semibold tracking-tight">€0</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Profile, matching, chat, confidential mode, export and deletion. Forever.
              </p>
            </Card>

            <Card className="lift p-6">
              <div className="flex items-center justify-between">
                <Eyebrow tone="match">Boost</Eyebrow>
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

        <WashBand
          stats={[
            { big: "0", small: "application forms, now and ever" },
            { big: "1", small: "profile, for every company on RCRUT" },
            { big: "€0", small: "to be here, to be matched, to be hired" },
          ]}
          title="Be found by the right people"
          body="About two minutes, and nobody sees your name until you want them to."
          action={
            <ButtonLink href="/signup" size="lg" tone="neutral" className="bg-white text-accent">
              Create your free profile
            </ButtonLink>
          }
        />
      </main>
      <PublicFooter />
    </div>
  );
}
