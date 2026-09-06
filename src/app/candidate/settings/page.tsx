import type { Metadata } from "next";
import Link from "next/link";
import { requireCandidate } from "@/lib/auth";
import { db } from "@/lib/db";
import { flags } from "@/lib/flags";
import { CANDIDATE_BOOST_PRICE, desiredRoleLimit } from "@/lib/plans";
import { setPrivacy } from "../actions";
import { PageHeader } from "@/components/ui";
import { SettingsRow, SettingsSection, Toggle } from "@/components/settings-ui";
import { ConsentPanel } from "@/components/consent-panel";
import { DangerZone } from "@/components/danger-zone";
import { BoostCard } from "./boost-card";
import { DiscoveryCard } from "./discovery-card";
import { PasswordCard } from "@/components/password-card";
import { RANKING_DISCLOSURE } from "@/lib/matching/ranking";
import { boostState } from "@/lib/boost";

export const metadata: Metadata = { title: "Settings" };

/**
 * Settings the way a phone app lays them out: short sections, one card each,
 * a line of grey text underneath saying what the section actually does.
 *
 * The order is deliberate. Whether you are visible at all comes first, then
 * what you are open to, then who can see your name, then the account. Anything
 * that ends the relationship sits at the very bottom.
 */
export default async function CandidateSettingsPage() {
  const { profileId, user } = await requireCandidate();
  const profile = await db.candidateProfile.findUniqueOrThrow({ where: { id: profileId } });

  const consents = await db.consentRecord.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });
  const latest = new Map<string, boolean>();
  for (const c of consents) if (!latest.has(c.kind)) latest.set(c.kind, c.granted);

  const boost = boostState(profile);

  return (
    <div className="mx-auto max-w-xl space-y-6 pb-4">
      <PageHeader title="Settings" description="What you are looking for, who can see it, and your account." />

      {flags.candidateBoost ? (
        <BoostCard
          active={boost.active}
          until={boost.until}
          daysLeft={boost.daysLeft}
          price={CANDIDATE_BOOST_PRICE}
          limit={desiredRoleLimit(true)}
        />
      ) : null}

      <DiscoveryCard
        values={{
          availability: profile.availability,
          remotePref: profile.remotePref,
          workTypes: profile.workTypes,
          desiredRoles: profile.desiredRoles,
          salaryMin: profile.salaryMin,
          salaryMax: profile.salaryMax,
          salaryCurrency: profile.salaryCurrency,
          roleLimit: desiredRoleLimit(boost.active),
        }}
      />

      <form action={setPrivacy}>
        <SettingsSection
          label="Who sees your name"
          footnote="Your skills, seniority and history stay visible either way, so matching still works. Everything hidden is revealed to a company the moment you both say yes, and to nobody else."
        >
          <SettingsRow
            label="Confidential mode"
            description="Hides your name, photo, employers and links from companies until you match."
            control={
              <Toggle
                name="confidential"
                label="Confidential mode"
                defaultChecked={profile.confidential}
              />
            }
          />
          <div className="px-5 py-4">
            <button
              type="submit"
              className="rounded-full border border-border-strong px-4 py-2 text-sm font-semibold transition-colors hover:bg-surface-2"
            >
              Save
            </button>
          </div>
        </SettingsSection>
      </form>

      <SettingsSection label="Your profile">
        <SettingsRow
          label="Photo, headline and history"
          description="Your CV, skills, experience and certifications."
          control={
            <Link
              href="/candidate/profile"
              className="rounded-full border border-border-strong px-4 py-2 text-sm font-semibold transition-colors hover:bg-surface-2"
            >
              Edit
            </Link>
          }
        />
        <SettingsRow
          label="Referrals"
          description="Your code, and a free month for both of you when somebody joins."
          control={
            <Link
              href="/candidate/referrals"
              className="rounded-full border border-border-strong px-4 py-2 text-sm font-semibold transition-colors hover:bg-surface-2"
            >
              Open
            </Link>
          }
        />
      </SettingsSection>

      <ConsentPanel
        consents={[
          {
            kind: "DATA_PROCESSING",
            label: "Process my data to produce matches",
            body: "Required to use jinder. Withdrawing this closes your account.",
            granted: latest.get("DATA_PROCESSING") ?? true,
            locked: true,
          },
          {
            kind: "AI_RANKING_DISCLOSURE",
            label: "I understand ordering is assisted by AI",
            body: "Scores rank queues; humans decide. You can ask a company how you were scored.",
            granted: latest.get("AI_RANKING_DISCLOSURE") ?? true,
            locked: true,
          },
          {
            kind: "MARKETING",
            label: "Send me product updates",
            body: "Occasional email about new features. Nothing about your matches.",
            granted: latest.get("MARKETING") ?? false,
            locked: false,
          },
        ]}
      />

      <SettingsSection label="How ordering works" footnote={RANKING_DISCLOSURE}>
        <SettingsRow
          label="Your queue is scored"
          description="Every score is broken down on the card, dimension by dimension, so you can see what it was built from."
        />
      </SettingsSection>

      <PasswordCard email={user.email} name={profile.fullName} />

      {/*
        These two live on the public site, which has its own header. Opening
        them in a new tab keeps jinder where you left it, so answering a
        question does not cost you the page you were on.
      */}
      <SettingsSection
        label="Help"
        footnote="Both open in a new tab, so you keep your place here."
      >
        <SettingsRow
          label="Help centre"
          description="Answers on matching, scores, confidential mode and your data."
          control={<ExternalLink href="/help" />}
        />
        <SettingsRow
          label="Contact us"
          description="A person reads every message."
          control={<ExternalLink href="/contact" />}
        />
      </SettingsSection>

      <DangerZone hidden={profile.availability === "NOT_LOOKING"} />
    </div>
  );
}

/** Opens on the public site in its own tab, and says so before you click it. */
function ExternalLink({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 rounded-full border border-border-strong px-4 py-2 text-sm font-semibold transition-colors hover:bg-surface-2"
    >
      Open
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
        <path d="M9 5h10v10" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M19 5 6 18" strokeLinecap="round" />
      </svg>
      <span className="sr-only">in a new tab</span>
    </a>
  );
}
