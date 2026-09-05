"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser, AuthError } from "@/lib/auth";
import { audit } from "@/lib/audit";

async function requireAdmin() {
  const user = await requireUser();
  if (user.type !== "ADMIN") throw new AuthError("Admin only", 403);
  return user;
}

export async function setCompanyVerified(formData: FormData) {
  const admin = await requireAdmin();
  const companyId = String(formData.get("companyId"));
  const verified = formData.get("verified") === "true";

  await db.company.update({ where: { id: companyId }, data: { verified } });
  await audit({
    actorId: admin.id,
    companyId,
    action: verified ? "admin.company.verify" : "admin.company.unverify",
    entityType: "Company",
    entityId: companyId,
  });
  revalidatePath("/admin/verification");
}

export async function resolveReport(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("reportId"));
  await db.report.update({
    where: { id },
    data: { resolved: true, resolvedNote: String(formData.get("note") ?? "") },
  });
  await audit({ actorId: admin.id, action: "admin.report.resolve", entityType: "Report", entityId: id });
  revalidatePath("/admin/reports");
}

export async function setUserStatus(formData: FormData) {
  const admin = await requireAdmin();
  const userId = String(formData.get("userId"));
  const status = String(formData.get("status")) as "ACTIVE" | "SUSPENDED";
  await db.user.update({ where: { id: userId }, data: { status } });
  await audit({
    actorId: admin.id,
    action: "admin.user.status",
    entityType: "User",
    entityId: userId,
    meta: { status },
  });
  revalidatePath("/admin/reports");
}

export async function markMessageHandled(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("messageId"));
  await db.contactMessage.update({
    where: { id },
    data: { handled: true, handledNote: String(formData.get("note") ?? "") },
  });
  await audit({
    actorId: admin.id,
    action: "admin.contact.handled",
    entityType: "ContactMessage",
    entityId: id,
  });
  revalidatePath("/admin/messages");
}
