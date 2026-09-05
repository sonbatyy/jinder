"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "./db";
import { destroySession, requireUser } from "./auth";
import { audit } from "./audit";
import type { ConsentKind } from "@prisma/client";

/**
 * Consent is recorded append-only: a new record per change, so the history of
 * what someone agreed to and when is reconstructible (spec §6).
 */
export async function setConsent(kind: ConsentKind, granted: boolean) {
  const user = await requireUser();
  await db.consentRecord.create({ data: { userId: user.id, kind, granted } });
  await audit({
    actorId: user.id,
    action: "consent.set",
    entityType: "ConsentRecord",
    meta: { kind, granted },
  });
  revalidatePath("/candidate/settings");
  revalidatePath("/company/settings");
}

/** Everything we hold on the caller, as a plain object. */
export async function exportMyData() {
  const user = await requireUser();
  const [profile, consents, notifications, referrals, memberships] = await Promise.all([
    db.candidateProfile.findUnique({
      where: { userId: user.id },
      include: {
        skills: { include: { skill: true } },
        experiences: true,
        educations: true,
        certifications: true,
        languages: true,
        links: true,
        swipes: true,
        matches: { include: { role: { include: { company: { select: { name: true } } } } } },
      },
    }),
    db.consentRecord.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } }),
    db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } }),
    db.referral.findMany({ where: { referrerId: user.id } }),
    db.companyMember.findMany({
      where: { userId: user.id },
      include: { company: { select: { name: true, slug: true } } },
    }),
  ]);

  const messages = await db.message.findMany({
    where: { senderId: user.id },
    orderBy: { createdAt: "asc" },
    select: { id: true, body: true, createdAt: true, conversationId: true },
  });

  await audit({ actorId: user.id, action: "data.export", entityType: "User", entityId: user.id });

  return {
    exportedAt: new Date().toISOString(),
    account: { id: user.id, email: user.email, type: user.type, createdAt: user.createdAt },
    profile,
    memberships,
    consents,
    messages,
    notifications,
    referrals,
  };
}

/**
 * Soft-delete: the account is closed and every personal field is scrubbed,
 * while swipe/match rows survive in de-identified form so the other side's
 * history doesn't develop holes.
 */
export async function deleteMyAccount() {
  const user = await requireUser();

  await db.$transaction(async (tx) => {
    const profile = await tx.candidateProfile.findUnique({ where: { userId: user.id } });
    if (profile) {
      await tx.experience.deleteMany({ where: { profileId: profile.id } });
      await tx.education.deleteMany({ where: { profileId: profile.id } });
      await tx.certification.deleteMany({ where: { profileId: profile.id } });
      await tx.candidateLanguage.deleteMany({ where: { profileId: profile.id } });
      await tx.profileLink.deleteMany({ where: { profileId: profile.id } });
      await tx.candidateSkill.deleteMany({ where: { profileId: profile.id } });
      await tx.candidateProfile.update({
        where: { id: profile.id },
        data: {
          fullName: "Deleted candidate",
          headline: "",
          bio: "",
          photoUrl: null,
          location: "",
          confidential: true,
          availability: "NOT_LOOKING",
          strengthScore: 0,
          desiredRoles: [],
          industries: [],
        },
      });
    }

    await tx.message.updateMany({
      where: { senderId: user.id },
      data: { body: "[message deleted with the account]" },
    });
    await tx.companyMember.updateMany({ where: { userId: user.id }, data: { active: false } });
    await tx.user.update({
      where: { id: user.id },
      data: {
        status: "DELETED",
        email: `deleted+${user.id}@jinder.invalid`,
        passwordHash: "",
      },
    });
  });

  await audit({ action: "account.deleted", entityType: "User", entityId: user.id });
  await destroySession();
  redirect("/");
}
