import type { Metadata } from "next";
import { requireCandidate } from "@/lib/auth";
import { db } from "@/lib/db";
import { candidateInclude, yearsOfExperience } from "@/lib/queries";
import { computeStrength, MIN_STRENGTH_TO_MATCH, strengthBand } from "@/lib/profile-strength";
import { Badge, Button, Card, CardHeader, Field, Input, Meter, PageHeader, Select } from "@/components/ui";
import { ProfileForm } from "./profile-form";
import { ProfileUploads } from "./uploads";
import {
  addCertification,
  addEducation,
  addExperience,
  addLanguage,
  addLink,
  addSkill,
  removeCertification,
  removeEducation,
  removeExperience,
  removeLanguage,
  removeLink,
  removeSkill,
} from "../actions";
import { RepeaterSection } from "./repeaters";
import { SkillPicker } from "./skill-picker";
import { LANGUAGE_LEVELS, LANGUAGE_LEVEL_LABELS } from "@/lib/languages";
import { ReferralBanner } from "@/components/referral-banner";
import { pendingReferralFor } from "@/lib/referrals";
import { ProfileViewsCard } from "@/components/profile-views-card";
import { profileViewsFor } from "@/lib/profile-views";
import { boostState } from "@/lib/boost";

export const metadata: Metadata = { title: "Your profile" };

export default async function ProfilePage() {
  const { profileId, user } = await requireCandidate();
  const profile = await db.candidateProfile.findUniqueOrThrow({
    where: { id: profileId },
    include: candidateInclude,
  });


  const referral = await pendingReferralFor(user.id, profile.strengthScore);
  const boost = boostState(profile);
  const views = await profileViewsFor(profileId, boost.active);

  const documents = await db.candidateDocument.findMany({
    where: { profileId },
    select: { id: true, kind: true, fileName: true, size: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
  const shape = (d: (typeof documents)[number]) => ({
    id: d.id,
    kind: d.kind,
    fileName: d.fileName,
    size: d.size,
    createdAt: d.createdAt.toISOString(),
  });
  const docs = {
    photo: documents.filter((d) => d.kind === "PHOTO").map(shape)[0] ?? null,
    cv: documents.filter((d) => d.kind === "CV").map(shape)[0] ?? null,
  };

  const strength = computeStrength({
    headline: profile.headline,
    bio: profile.bio,
    hasPhoto: !!docs.photo || !!profile.photoUrl,
    location: profile.location,
    seniority: profile.seniority,
    salaryMin: profile.salaryMin,
    desiredRoles: profile.desiredRoles,
    skillCount: profile.skills.length,
    experienceCount: profile.experiences.length,
    educationCount: profile.educations.length,
    certificationCount: profile.certifications.length,
    languageCount: profile.languages.length,
    linkCount: profile.links.length,
  });
  const band = strengthBand(strength.score);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
      <div className="min-w-0 space-y-6">
        <PageHeader
          title="Your profile"
          description="This is exactly what a company sees when your card comes up. Nothing more, nothing hidden."
        />

        {referral ? <ReferralBanner {...referral} /> : null}

        <ProfileViewsCard views={views} boosted={boost.active} />

        <ProfileUploads
          fullName={profile.fullName}
          photo={docs.photo}
          cv={docs.cv}
        />

        <ProfileForm
          profile={{
            fullName: profile.fullName,
            headline: profile.headline,
            bio: profile.bio,
            location: profile.location,
            seniority: profile.seniority ?? "",
            linkedinUrl: profile.linkedinUrl ?? "",
          }}
        />

        <Card>
          <CardHeader
            title="Skills"
            description="The strongest signal on your profile. Roles are matched on these."
          />
          <div className="space-y-4 p-5">
            <div className="flex flex-wrap gap-1.5">
              {profile.skills.length === 0 ? (
                <p className="text-sm text-faint">No skills yet. Add at least three.</p>
              ) : (
                profile.skills.map((s) => (
                  <form key={s.id} action={removeSkill} className="contents">
                    <input type="hidden" name="skillId" value={s.skillId} />
                    <button
                      type="submit"
                      className="group inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent transition-colors hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                      title="Remove"
                    >
                      {s.skill.name}
                      <span className="text-[10px] opacity-60 group-hover:opacity-100">✕</span>
                    </button>
                  </form>
                ))
              )}
            </div>

            <form
              action={addSkill}
              className="grid gap-4 border-t border-border pt-5 sm:grid-cols-[1fr_12rem_auto] sm:items-end"
            >
              {/*
                Skills you already have are dropped from the list. Offering
                React to somebody who has React is offering them a mistake.
              */}
              <Field label="Skill" required>
                <SkillPicker taken={profile.skills.map((s) => s.skill.name)} />
              </Field>
              <Field label="How good you are">
                <Select name="level" defaultValue="INTERMEDIATE">
                  {["BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT"].map((l) => (
                    <option key={l} value={l}>
                      {l.charAt(0) + l.slice(1).toLowerCase()}
                    </option>
                  ))}
                </Select>
              </Field>
              <Button type="submit">Add</Button>
            </form>
          </div>
        </Card>

        <RepeaterSection
          title="Work experience"
          description={`${yearsOfExperience(profile.experiences)} years counted so far.`}
          addAction={addExperience}
          removeAction={removeExperience}
          items={profile.experiences.map((e) => ({
            id: e.id,
            primary: e.title,
            secondary: `${e.company}${e.location ? ` · ${e.location}` : ""}`,
            meta: `${e.startDate.getFullYear()} to ${e.current ? "present" : (e.endDate?.getFullYear() ?? "now")}`,
            body: e.description,
          }))}
          fields={[
            { name: "title", label: "Job title", required: true, placeholder: "Senior Product Manager" },
            { name: "company", label: "Company", required: true, placeholder: "Northwind" },
            { name: "location", label: "Location", type: "location" },
            { name: "startDate", label: "Start date", type: "date", required: true },
            { name: "endDate", label: "End date", type: "date" },
            { name: "current", label: "I still work here", type: "checkbox" },
            { name: "description", label: "What you did", type: "textarea", placeholder: "Owned the payments roadmap…" },
          ]}
        />

        <RepeaterSection
          title="Education"
          addAction={addEducation}
          removeAction={removeEducation}
          items={profile.educations.map((e) => ({
            id: e.id,
            primary: e.degree || "Studies",
            secondary: e.school,
            meta: e.endYear ? String(e.endYear) : "",
            body: e.field,
          }))}
          fields={[
            { name: "school", label: "School", required: true, placeholder: "EPITA" },
            { name: "degree", label: "Degree", placeholder: "MSc Computer Science" },
            { name: "field", label: "Field", placeholder: "Distributed systems" },
            { name: "endYear", label: "Graduation year", type: "number", placeholder: "2019" },
          ]}
        />

        <RepeaterSection
          title="Certifications and courses"
          description="Anything you have earned: a certification, a course, an accreditation."
          addAction={addCertification}
          removeAction={removeCertification}
          items={profile.certifications.map((c) => {
            const expired = !!c.expiresAt && c.expiresAt < new Date();
            return {
              id: c.id,
              primary: c.name,
              secondary: c.issuer,
              meta: [
                c.issuedAt ? String(c.issuedAt.getFullYear()) : null,
                c.expiresAt
                  ? `${expired ? "expired" : "expires"} ${c.expiresAt.getFullYear()}`
                  : null,
              ]
                .filter(Boolean)
                .join(" · "),
              body: "",
            };
          })}
          fields={[
            { name: "name", label: "What you earned", required: true, placeholder: "AWS Solutions Architect" },
            { name: "issuer", label: "Who issued it", placeholder: "Amazon Web Services" },
            { name: "issuedAt", label: "Date earned", type: "date" },
            {
              name: "expiresAt",
              label: "Expires",
              type: "date",
              hint: "Optional. Leave blank if it does not expire.",
            },
          ]}
        />

        <RepeaterSection
          title="Languages"
          addAction={addLanguage}
          removeAction={removeLanguage}
          items={profile.languages.map((l) => ({
            id: l.id,
            primary: l.name,
            secondary: l.level,
            meta: "",
            body: "",
          }))}
          fields={[
            {
              name: "name",
              label: "Language",
              type: "language",
              required: true,
              placeholder: "Start typing a language",
              exclude: profile.languages.map((l) => l.name),
            },
            {
              name: "level",
              label: "How well you speak it",
              type: "select",
              options: [...LANGUAGE_LEVELS],
              labels: LANGUAGE_LEVEL_LABELS,
            },
          ]}
        />

        <RepeaterSection
          title="Portfolio & links"
          addAction={addLink}
          removeAction={removeLink}
          items={profile.links.map((l) => ({
            id: l.id,
            primary: l.label,
            secondary: l.url,
            meta: "",
            body: "",
          }))}
          fields={[
            { name: "label", label: "Label", required: true, placeholder: "GitHub" },
            { name: "url", label: "URL", type: "url", required: true, placeholder: "https://github.com/you" },
          ]}
        />
      </div>

      <aside className="lg:sticky lg:top-24">
        <Card className="p-5">
          <div className="flex items-baseline justify-between">
            <h2 className="font-semibold">Profile strength</h2>
            <Badge tone={band.tone === "high" ? "ok" : band.tone === "mid" ? "accent" : "warn"}>
              {band.label}
            </Badge>
          </div>
          <p className="mt-3 text-3xl font-semibold tabular-nums">{strength.score}%</p>
          <div className="mt-2">
            <Meter value={strength.score} tone={band.tone === "high" ? "ok" : band.tone === "mid" ? "brand" : "warn"} />
          </div>
          <p className="mt-3 text-sm text-muted">
            {strength.matchable
              ? "You are above the matching threshold, so recruiters can see you."
              : `Reach ${MIN_STRENGTH_TO_MATCH}% to appear in recruiter queues and express interest in roles.`}
          </p>

          {strength.missing.length ? (
            <>
              <p className="mt-5 text-xs font-medium uppercase tracking-wide text-faint">
                Biggest wins left
              </p>
              <ul className="mt-2 space-y-2">
                {strength.missing.slice(0, 6).map((m) => (
                  <li key={m.key} className="flex items-start justify-between gap-3 text-sm">
                    <span className="text-muted">{m.label}</span>
                    <span className="shrink-0 font-mono text-xs text-[var(--ok)]">+{m.points}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-5 text-sm text-[var(--ok)]">Everything filled in. Nicely done.</p>
          )}
        </Card>
      </aside>
    </div>
  );
}
