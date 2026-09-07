"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireCandidate } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { computeStrength, MIN_STRENGTH_TO_MATCH } from "@/lib/profile-strength";
import { notify } from "@/lib/notifications";
import { maybeIssueReferralReward, grantBoostMonth } from "@/lib/referrals";
import { boostState } from "@/lib/boost";
import { recordSwipe, undoLastSwipe } from "@/lib/swipe";
import { slugifySkill } from "@/lib/cv/vocabulary";
import { getCvParser, type ParsedCv } from "@/lib/cv";
import { flags } from "@/lib/flags";
import { desiredRoleLimit } from "@/lib/plans";
import type { Availability, RemotePref, Seniority, SkillLevel, WorkType } from "@prisma/client";

export type ActionState = { error?: string; ok?: string };

/** Recomputes and persists the strength score after any profile edit. */
export async function refreshStrength(profileId: string) {
  const p = await db.candidateProfile.findUniqueOrThrow({
    where: { id: profileId },
    include: {
      _count: {
        select: {
          skills: true,
          experiences: true,
          educations: true,
          certifications: true,
          languages: true,
          links: true,
          // Photos live as documents. Counting the old photoUrl column alone
          // meant the stored score was eight points below the one the profile
          // page showed, and the stored one is what gates matching.
          documents: true,
        },
      },
      documents: { where: { kind: "PHOTO" }, select: { id: true }, take: 1 },
    },
  });
  const { score } = computeStrength({
    headline: p.headline,
    bio: p.bio,
    hasPhoto: p.documents.length > 0 || !!p.photoUrl,
    location: p.location,
    seniority: p.seniority,
    salaryMin: p.salaryMin,
    desiredRoles: p.desiredRoles,
    skillCount: p._count.skills,
    experienceCount: p._count.experiences,
    educationCount: p._count.educations,
    certificationCount: p._count.certifications,
    languageCount: p._count.languages,
    linkCount: p._count.links,
  });
  await db.candidateProfile.update({ where: { id: profileId }, data: { strengthScore: score } });
  await maybeIssueReferralReward(p.userId, score);
  return score;
}

// ------------------------------------------------------------ profile

/**
 * Who you are. What you want lives in discoverySchema below, on the settings
 * page, because the two are edited at completely different moments: your
 * history changes once a year, what you will accept changes with your mood.
 */
const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Name is required"),
  headline: z.string().trim().max(120).default(""),
  bio: z.string().trim().max(2000).default(""),
  location: z.string().trim().max(120).default(""),
  seniority: z.enum(["INTERN", "JUNIOR", "MID", "SENIOR", "LEAD", "PRINCIPAL"]).or(z.literal("")),
  linkedinUrl: z
    .string()
    .trim()
    .url("Your LinkedIn needs to be a full address, starting with https://")
    .refine((v) => /linkedin\.com\//i.test(v), "That is not a LinkedIn address")
    .or(z.literal(""))
    .default(""),
});

export async function saveProfile(_: ActionState, formData: FormData): Promise<ActionState> {
  const { profileId, user } = await requireCandidate();
  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;

  await db.candidateProfile.update({
    where: { id: profileId },
    data: {
      fullName: d.fullName,
      headline: d.headline,
      bio: d.bio,
      location: d.location,
      seniority: d.seniority ? (d.seniority as Seniority) : null,
      linkedinUrl: d.linkedinUrl || null,
    },
  });

  await refreshStrength(profileId);
  await audit({ actorId: user.id, action: "profile.update", entityType: "CandidateProfile", entityId: profileId });
  revalidatePath("/candidate/profile");
  revalidatePath("/candidate/settings");
  return { ok: "Profile saved." };
}

// ------------------------------------------------------------ discovery

const discoverySchema = z.object({
  /**
   * Absent while the profile is hidden. Saving what you are looking for must
   * not quietly put you back in front of companies: coming back is its own
   * decision, made with its own button.
   */
  availability: z.enum(["ACTIVELY_LOOKING", "OPEN"]).optional(),
  remotePref: z.enum(["ONSITE", "HYBRID", "REMOTE", "ANY"]),
  salaryMin: z.coerce.number().int().min(0).max(100_000_000).or(z.nan()).optional(),
  salaryMax: z.coerce.number().int().min(0).max(100_000_000).or(z.nan()).optional(),
  salaryCurrency: z.string().trim().min(3).max(3).default("EUR"),
});

/**
 * What you are open to. Everything the matching engine reads about your
 * preferences is set here, in one place, so a change to any of it visibly
 * changes who you are shown to.
 */
export async function saveDiscovery(_: ActionState, formData: FormData): Promise<ActionState> {
  const { profileId, user } = await requireCandidate();
  const parsed = discoverySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;

  const current = await db.candidateProfile.findUniqueOrThrow({ where: { id: profileId } });
  const boosted = boostState(current).active;
  const limit = desiredRoleLimit(boosted);
  const desiredRoles = [...new Set(formData.getAll("desiredRoles").map(String).filter(Boolean))];
  if (desiredRoles.length > limit) {
    return {
      error: boosted
        ? `Boost lets you look for up to ${limit} jobs at once.`
        : "On the free plan you can look for one job at a time. Boost lets you look for up to five.",
    };
  }

  const min = Number.isFinite(d.salaryMin) ? (d.salaryMin as number) : null;
  const max = Number.isFinite(d.salaryMax) ? (d.salaryMax as number) : null;
  if (min !== null && max !== null && min > max)
    return { error: "Your salary range starts higher than it ends." };

  const workTypes = formData.getAll("workTypes").map(String).filter(Boolean) as WorkType[];
  if (workTypes.length === 0)
    return { error: "Pick at least one kind of work, otherwise no role can reach you." };

  await db.candidateProfile.update({
    where: { id: profileId },
    data: {
      ...(d.availability ? { availability: d.availability as Availability } : {}),
      remotePref: d.remotePref as RemotePref,
      salaryMin: min,
      salaryMax: max,
      salaryCurrency: d.salaryCurrency,
      desiredRoles,
      workTypes,
    },
  });

  await refreshStrength(profileId);
  await audit({
    actorId: user.id,
    action: "profile.discovery",
    entityType: "CandidateProfile",
    entityId: profileId,
  });
  revalidatePath("/candidate/settings");
  revalidatePath("/candidate/discover");
  return { ok: "Saved. This changes who you are shown to." };
}

/**
 * Hide, or come back.
 *
 * Hiding is the alternative offered before deleting, and it is deliberately
 * not a switch buried among the other preferences: it is a decision with its
 * own button in both directions. Nothing is deleted, no match is broken, and
 * conversations already open carry on.
 */
export async function setHidden(hidden: boolean) {
  const { profileId, user } = await requireCandidate();
  await db.candidateProfile.update({
    where: { id: profileId },
    data: { availability: hidden ? "NOT_LOOKING" : "OPEN" },
  });
  await audit({
    actorId: user.id,
    action: hidden ? "profile.hide" : "profile.unhide",
    entityType: "CandidateProfile",
    entityId: profileId,
  });
  revalidatePath("/candidate/settings");
  revalidatePath("/candidate/discover");
  return { ok: true as const };
}

export async function setPrivacy(formData: FormData) {
  const { profileId, user } = await requireCandidate();
  const confidential = formData.get("confidential") === "on";
  await db.candidateProfile.update({ where: { id: profileId }, data: { confidential } });
  await audit({
    actorId: user.id,
    action: "profile.confidential",
    entityType: "CandidateProfile",
    entityId: profileId,
    meta: { confidential },
  });
  revalidatePath("/candidate/settings");
}

/**
 * Turn Boost on or off.
 *
 * Turning it on adds a month to whatever is already on the clock rather than
 * replacing it, so buying while a referral month is running gives you both.
 * Turning it off ends it now: the settings card asks before doing that,
 * because the remaining days do not come back.
 */
export async function toggleBoost() {
  if (!flags.candidateBoost) return;
  const { profileId, user } = await requireCandidate();
  const current = await db.candidateProfile.findUniqueOrThrow({ where: { id: profileId } });
  const turningOn = !boostState(current).active;

  if (turningOn) {
    await grantBoostMonth(user.id);
  } else {
    await db.candidateProfile.update({
      where: { id: profileId },
      data: { boostActive: false, boostUntil: null },
    });
  }

  await audit({
    actorId: user.id,
    action: turningOn ? "boost.enable" : "boost.disable",
    entityType: "CandidateProfile",
    entityId: profileId,
  });
  revalidatePath("/candidate/settings");
  revalidatePath("/candidate/referrals");
  revalidatePath("/candidate/discover");
}

// ------------------------------------------------------------ sub-entities

export async function addSkill(formData: FormData) {
  const { profileId } = await requireCandidate();
  const name = String(formData.get("skill") ?? "").trim();
  if (!name) return;
  const slug = slugifySkill(name);
  const skill = await db.skill.upsert({
    where: { slug },
    create: { name, slug },
    update: {},
  });
  await db.candidateSkill.upsert({
    where: { profileId_skillId: { profileId, skillId: skill.id } },
    create: {
      profileId,
      skillId: skill.id,
      level: (String(formData.get("level") ?? "INTERMEDIATE") as SkillLevel) ?? "INTERMEDIATE",
      years: Number(formData.get("years") ?? 0) || 0,
    },
    update: { level: String(formData.get("level") ?? "INTERMEDIATE") as SkillLevel },
  });
  await refreshStrength(profileId);
  revalidatePath("/candidate/profile");
}

export async function removeSkill(formData: FormData) {
  const { profileId } = await requireCandidate();
  await db.candidateSkill.deleteMany({
    where: { profileId, skillId: String(formData.get("skillId")) },
  });
  await refreshStrength(profileId);
  revalidatePath("/candidate/profile");
}

export async function addExperience(formData: FormData) {
  const { profileId } = await requireCandidate();
  const title = String(formData.get("title") ?? "").trim();
  const company = String(formData.get("company") ?? "").trim();
  if (!title || !company) return;
  const start = String(formData.get("startDate") ?? "");
  const end = String(formData.get("endDate") ?? "");
  const current = formData.get("current") === "on";
  await db.experience.create({
    data: {
      profileId,
      title,
      company,
      location: String(formData.get("location") ?? ""),
      description: String(formData.get("description") ?? ""),
      startDate: start ? new Date(start) : new Date(),
      endDate: current || !end ? null : new Date(end),
      current,
    },
  });
  await refreshStrength(profileId);
  revalidatePath("/candidate/profile");
}

export async function removeExperience(formData: FormData) {
  const { profileId } = await requireCandidate();
  await db.experience.deleteMany({ where: { id: String(formData.get("id")), profileId } });
  await refreshStrength(profileId);
  revalidatePath("/candidate/profile");
}

export async function addEducation(formData: FormData) {
  const { profileId } = await requireCandidate();
  const school = String(formData.get("school") ?? "").trim();
  if (!school) return;
  await db.education.create({
    data: {
      profileId,
      school,
      degree: String(formData.get("degree") ?? ""),
      field: String(formData.get("field") ?? ""),
      endYear: Number(formData.get("endYear") ?? 0) || null,
    },
  });
  await refreshStrength(profileId);
  revalidatePath("/candidate/profile");
}

export async function removeEducation(formData: FormData) {
  const { profileId } = await requireCandidate();
  await db.education.deleteMany({ where: { id: String(formData.get("id")), profileId } });
  await refreshStrength(profileId);
  revalidatePath("/candidate/profile");
}

export async function addCertification(formData: FormData) {
  const { profileId } = await requireCandidate();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;
  await db.certification.create({
    data: {
      profileId,
      name,
      issuer: String(formData.get("issuer") ?? ""),
      issuedAt: formData.get("issuedAt") ? new Date(String(formData.get("issuedAt"))) : null,
      expiresAt: formData.get("expiresAt") ? new Date(String(formData.get("expiresAt"))) : null,
    },
  });
  await refreshStrength(profileId);
  revalidatePath("/candidate/profile");
}

export async function removeCertification(formData: FormData) {
  const { profileId } = await requireCandidate();
  await db.certification.deleteMany({ where: { id: String(formData.get("id")), profileId } });
  await refreshStrength(profileId);
  revalidatePath("/candidate/profile");
}

export async function addLanguage(formData: FormData) {
  const { profileId } = await requireCandidate();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;
  await db.candidateLanguage.upsert({
    where: { profileId_name: { profileId, name } },
    create: { profileId, name, level: String(formData.get("level") ?? "B2") },
    update: { level: String(formData.get("level") ?? "B2") },
  });
  await refreshStrength(profileId);
  revalidatePath("/candidate/profile");
}

export async function removeLanguage(formData: FormData) {
  const { profileId } = await requireCandidate();
  await db.candidateLanguage.deleteMany({ where: { id: String(formData.get("id")), profileId } });
  await refreshStrength(profileId);
  revalidatePath("/candidate/profile");
}

export async function addLink(formData: FormData) {
  const { profileId } = await requireCandidate();
  const url = String(formData.get("url") ?? "").trim();
  if (!url) return;
  await db.profileLink.create({
    data: { profileId, url, label: String(formData.get("label") ?? "Link") },
  });
  await refreshStrength(profileId);
  revalidatePath("/candidate/profile");
}

export async function removeLink(formData: FormData) {
  const { profileId } = await requireCandidate();
  await db.profileLink.deleteMany({ where: { id: String(formData.get("id")), profileId } });
  await refreshStrength(profileId);
  revalidatePath("/candidate/profile");
}

// ------------------------------------------------------------ CV import

export async function parseCv(_: unknown, formData: FormData): Promise<{ error?: string; cv?: ParsedCv }> {
  await requireCandidate();
  const file = formData.get("cv");
  let text = String(formData.get("text") ?? "");

  if (file instanceof File && file.size > 0) {
    if (file.size > 2_000_000) return { error: "That file is larger than 2 MB." };
    text = await file.text();
  }
  if (text.trim().length < 40)
    return { error: "Paste your CV text or upload a .txt / .md file with at least a few lines." };

  const cv = await getCvParser().parse(text);
  return { cv };
}

/** Writes a reviewed, candidate-approved parse result into the profile. */
export async function applyCv(payload: ParsedCv) {
  const { profileId, user } = await requireCandidate();

  await db.candidateProfile.update({
    where: { id: profileId },
    data: {
      ...(payload.fullName ? { fullName: payload.fullName } : {}),
      ...(payload.headline ? { headline: payload.headline } : {}),
      ...(payload.location ? { location: payload.location } : {}),
      ...(payload.bio ? { bio: payload.bio } : {}),
    },
  });

  for (const name of payload.skills.slice(0, 40)) {
    const slug = slugifySkill(name);
    const skill = await db.skill.upsert({ where: { slug }, create: { name, slug }, update: {} });
    await db.candidateSkill.upsert({
      where: { profileId_skillId: { profileId, skillId: skill.id } },
      create: { profileId, skillId: skill.id },
      update: {},
    });
  }

  for (const [i, exp] of payload.experiences.slice(0, 12).entries()) {
    await db.experience.create({
      data: {
        profileId,
        title: exp.title || "Role",
        company: exp.company || "Not stated",
        description: exp.description,
        current: exp.current,
        startDate: exp.startDate ? new Date(exp.startDate) : new Date(),
        endDate: exp.endDate ? new Date(exp.endDate) : null,
        sortIndex: i,
      },
    });
  }

  for (const [i, edu] of payload.educations.slice(0, 8).entries()) {
    await db.education.create({
      data: {
        profileId,
        school: edu.school || "Not stated",
        degree: edu.degree || "",
        field: edu.field ?? "",
        startYear: edu.startYear,
        endYear: edu.endYear,
        sortIndex: i,
      },
    });
  }

  for (const name of payload.languages.slice(0, 10)) {
    await db.candidateLanguage.upsert({
      where: { profileId_name: { profileId, name } },
      create: { profileId, name },
      update: {},
    });
  }

  for (const name of payload.certifications.slice(0, 10)) {
    await db.certification.create({ data: { profileId, name } });
  }

  for (const link of payload.links.slice(0, 6)) {
    await db.profileLink.create({ data: { profileId, label: link.label, url: link.url } });
  }

  const score = await refreshStrength(profileId);
  await audit({
    actorId: user.id,
    action: "profile.cvImport",
    entityType: "CandidateProfile",
    entityId: profileId,
    meta: { skills: payload.skills.length, experiences: payload.experiences.length },
  });
  return { score };
}

export async function finishOnboarding() {
  await requireCandidate();
  redirect("/candidate/profile");
}

// ------------------------------------------------------------ swiping

export async function swipeRole(roleId: string, direction: "RIGHT" | "LEFT", passReason?: string) {
  const { profileId, user } = await requireCandidate();
  const profile = await db.candidateProfile.findUniqueOrThrow({ where: { id: profileId } });
  if (direction === "RIGHT" && profile.strengthScore < 50) {
    return { error: "Get your profile to 50% before you can express interest." };
  }
  const result = await recordSwipe({
    actor: "CANDIDATE",
    direction,
    candidateId: profileId,
    roleId,
    actorUserId: user.id,
    passReason,
  });
  revalidatePath("/candidate/discover");
  return result;
}

/**
 * Take back the last swipe, and say which role it was.
 *
 * The deck needs the id: undoing puts that role back into the deck, which
 * changes the list the deck is rendering, so stepping an index backwards lands
 * on whatever happens to sit there rather than on the card you took back.
 */
export async function undoMySwipe() {
  const { profileId, user } = await requireCandidate();
  const result = await undoLastSwipe({ actor: "CANDIDATE", candidateId: profileId, actorUserId: user.id });
  revalidatePath("/candidate/discover");
  return result.undone
    ? { ok: true as const, roleId: result.swipe.roleId }
    : { ok: false as const, reason: result.reason };
}


// ------------------------------------------------------------ documents

const MAX_UPLOAD_BYTES = 5_000_000;

const ACCEPTED: Record<"CV" | "PHOTO", string[]> = {
  CV: ["application/pdf"],
  PHOTO: ["image/jpeg", "image/png", "image/webp"],
};

/**
 * Stores a file against the profile.
 *
 * The CV is kept as the candidate uploaded it rather than being parsed and
 * thrown away: a recruiter reading the real document is worth more than our
 * summary of it, and the parse is only ever a convenience for filling fields.
 *
 * Photo and CV are single: uploading replaces the previous one.
 */
export async function uploadDocument(_: ActionState, formData: FormData): Promise<ActionState> {
  const { profileId, user } = await requireCandidate();

  const kind = String(formData.get("kind") ?? "") as "CV" | "PHOTO";
  if (!(kind in ACCEPTED)) return { error: "Unknown document type" };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a file first" };
  if (file.size > MAX_UPLOAD_BYTES)
    return { error: `That file is ${(file.size / 1e6).toFixed(1)} MB. The limit is 5 MB.` };
  if (!ACCEPTED[kind].includes(file.type))
    return {
      error:
        kind === "PHOTO" ? "Photos must be a JPEG, PNG or WebP." : "Your CV must be a PDF.",
    };

  const data = Buffer.from(await file.arrayBuffer());

  // One of each: uploading replaces whatever was there.
  await db.candidateDocument.deleteMany({ where: { profileId, kind } });

  await db.candidateDocument.create({
    data: { profileId, kind, fileName: file.name, mimeType: file.type, size: file.size, data },
  });

  await refreshStrength(profileId);
  await audit({
    actorId: user.id,
    action: "document.upload",
    entityType: "CandidateDocument",
    meta: { kind, size: file.size },
  });
  revalidatePath("/candidate/profile");
  return { ok: kind === "CV" ? "CV attached." : "Photo updated." };
}

export async function deleteDocument(formData: FormData) {
  const { profileId } = await requireCandidate();
  await db.candidateDocument.deleteMany({
    where: { id: String(formData.get("id")), profileId },
  });
  await refreshStrength(profileId);
  revalidatePath("/candidate/profile");
}
