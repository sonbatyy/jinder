import type { Metadata } from "next";
import { PublicFooter, PublicNav } from "@/components/public-chrome";
import { appHome } from "@/lib/app-home";
import {
  WashBand,
  Eyebrow,
  FeatureList,
  FeatureRow,
  InlineLink,
  MarketingHero,
  PromiseList,
  Section,
} from "@/components/marketing";
import { QueueIllustration, MatchIllustration, SwipeIllustration } from "@/components/illustrations";
import { Badge, ButtonLink, Card } from "@/components/ui";
import { MetroMap } from "@/components/metro-map";
import { ROLE_BLURBS, ROLE_LABELS } from "@/lib/permissions";
import { PLANS } from "@/lib/plans";
import { WEIGHTS } from "@/lib/matching/engine";
import type { CompanyRole } from "@prisma/client";

export const metadata: Metadata = {
  title: "For companies",
  description:
    "A separate account per open role, a ranked and explainable candidate queue, team permissions and pricing by the seat.",
};

const ROLES: CompanyRole[] = ["OWNER", "HIRING_LEAD", "HIRING_MANAGER", "OBSERVER"];

const DIMENSIONS = [
  { label: "Skills", weight: WEIGHTS.skills, body: "Overlap with what you listed. Must haves count double." },
  { label: "Experience", weight: WEIGHTS.experience, body: "Years against your minimum, overlapping jobs counted once." },
  { label: "Seniority", weight: WEIGHTS.seniority, body: "Distance from the level you posted." },
  { label: "Location", weight: WEIGHTS.location, body: "Remote, hybrid or on site fit, plus city." },
  { label: "Compensation", weight: WEIGHTS.compensation, body: "Their expectation against your band." },
  { label: "Languages", weight: WEIGHTS.languages, body: "How many you require that they speak." },
];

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


export default async function ForCompaniesPage() {
  const signedInAs = await appHome();

  return (
    <div className="flex min-h-screen flex-col">
      <PublicNav signedInAs={signedInAs ?? undefined} />
      <main className="flex-1">
        <MarketingHero
          eyebrow="For companies and recruiters"
          tone="trust"
          title="One account per open role. Only the people who fit it."
          lede="Most hiring tools give you one inbox and let you drown in it. Here each open position gets its own account, its own requirements and its own queue."
        >
          <ButtonLink href="/signup" size="lg">
            Start hiring
          </ButtonLink>
          <ButtonLink href="/pricing" tone="neutral" size="lg">
            See pricing
          </ButtonLink>
        </MarketingHero>

        <FeatureRow
          eyebrow="Role accounts"
          tone="trust"
          title="One account per open position. Never one shared inbox."
          body="Requirements, queue, shortlist and analytics all live per role. Close one without touching the others, and run twenty in parallel without any of them contaminating each other."
          bullets={[
            "A ServiceNow developer never lands in the product manager pile",
            "A browse account with no requirements sees every candidate who can be matched",
            "Verticals segment interns, contract and full time",
          ]}
          visual={<QueueIllustration />}
        />

        <FeatureRow
          eyebrow="The queue"
          tone="money"
          title="Ranked, explained, and always yours to override."
          body="Every candidate carries a score split across six named dimensions, with the matched skills and the exact gaps listed. Anyone who already liked your role is flagged, so you know who is warm before you spend a minute."
          bullets={[
            "Reorder by score, recency or profile strength whenever you like",
            "One toggle reveals everyone, with the count of who was filtered",
            "Passing is never final and never automatic: a human always decides",
          ]}
          reverse
          visual={<SwipeIllustration />}
        />

        <FeatureRow
          eyebrow="After the match"
          tone="match"
          title="Chat, then escalate without leaving it."
          body="A mutual yes opens a conversation. Propose a video call or an in person meeting with a time and a place from inside the chat, and they move to talking on their own."
          bullets={[
            "Internal notes per candidate, visible to the team by permission",
            "Every move attributed to whoever made it, in an audit trail",
            "Funnel analytics per role, plus your average time to reply",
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

        <Section title="What your team gets">
          <FeatureList
            items={[
              {
                title: "A separate account per position",
                body: "Requirements, queue, shortlist and analytics live per role. Run twenty in parallel without any of them contaminating each other.",
              },
              {
                title: "A queue that shows its work",
                body: "Every candidate carries a score split across six named dimensions, with matched skills and exact gaps listed.",
              },
              {
                title: "The everyone, one click away",
                body: "The default queue shows who cleared the bar. One toggle reveals everyone else, with the count shown.",
              },
              {
                title: "Browse mode",
                body: "A requirement free account over every candidate who can be matched, filtered by skills, location, seniority or availability.",
              },
              {
                title: "Shortlist and notes",
                body: "Saved, talking, done. Two of the three move on their own, with internal notes and every change attributed to whoever made it.",
              },
              {
                title: "Funnel analytics",
                body: "Surfaced, liked, matched, replied, interviewing, per role, plus your average time to reply.",
              },
            ]}
          />
        </Section>

        <Section
          title="How the score is built"
          lede="Six weighted dimensions that add up to 100. Identical for every company on the platform."
        >
          <ul className="grid max-w-3xl gap-x-14 gap-y-5 sm:grid-cols-2">
            {DIMENSIONS.map((d) => (
              <li key={d.label} className="flex gap-4">
                <span className="w-7 shrink-0 font-mono text-sm text-accent tabular-nums">
                  {d.weight}
                </span>
                <div className="min-w-0">
                  <p className="font-medium">{d.label}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted">{d.body}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-12">
            <PromiseList
              items={[
                "The score never rejects anyone, it only orders your queue",
                "It never changes based on what a company pays",
                "Your own sort choice always wins over the default",
                "Candidates are told plainly that ordering is computed with AI",
              ]}
            />
          </div>
          <p className="mt-8 max-w-2xl text-sm leading-relaxed text-muted">
            Ranking can be switched off per deployment for stricter jurisdictions. Matching and the
            explanations survive. More in the <InlineLink href="/help">help centre</InlineLink>.
          </p>
        </Section>

        <Section
          title="Who on your team can do what"
          lede="Four tiers, enforced on the server. What a tier cannot do, it cannot do by any route."
        >
          <ul
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
            data-reveal-stagger
            data-reveal-step="70"
          >
            {ROLES.map((role, i) => {
              const tones = ["match", "trust", "money", "craft"] as const;
              const tone = tones[i];
              return (
                <li key={role}>
                  <Card className="lift h-full p-5">
                    <Eyebrow tone={tone}>{ROLE_LABELS[role]}</Eyebrow>
                    <p className="mt-3 text-sm leading-relaxed text-muted">{ROLE_BLURBS[role]}</p>
                  </Card>
                </li>
              );
            })}
          </ul>
        </Section>

        <Section title="What it costs" tight>
          <ul className="grid gap-4 md:grid-cols-3" data-reveal-stagger data-reveal-step="80">
            {PLANS.map((plan) => (
              <li key={plan.id}>
                <Card className="lift h-full p-6">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold">{plan.name}</h3>
                    {plan.highlight ? <Badge tone="accent">popular</Badge> : null}
                  </div>
                  <p className="mt-3 text-2xl font-semibold tabular-nums">
                    €{plan.priceMonthly}
                    <span className="text-sm font-normal text-muted"> / month</span>
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    {plan.includedRoles === "unlimited"
                      ? "Unlimited roles"
                      : `${plan.includedRoles} roles`}
                    , {plan.includedSeats} seats, {plan.monthlyCredits} credits.
                  </p>
                </Card>
              </li>
            ))}
          </ul>
          <p className="mt-8 max-w-2xl text-sm leading-relaxed text-muted">
            Credits only apply to scarce profiles and you always see the cost first. Detail on the{" "}
            <InlineLink href="/pricing">pricing page</InlineLink>.
          </p>
        </Section>

        <WashBand
          stats={[
            { big: "1", small: "queue per job, never one shared inbox" },
            { big: "100", small: "points of score, every one of them explained" },
            { big: "0", small: "cold outreach. They said yes before you wrote" },
          ]}
          title="See your first queue in five minutes"
          body="Create the account, write one job, and the people who fit start appearing."
          action={
            <ButtonLink href="/signup" size="lg" tone="neutral" className="bg-white text-accent">
              Start hiring free
            </ButtonLink>
          }
        />
      </main>
      <PublicFooter />
    </div>
  );
}
