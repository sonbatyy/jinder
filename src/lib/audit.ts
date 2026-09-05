import "server-only";
import { db } from "./db";
import type { Prisma } from "@prisma/client";

/**
 * Append-only audit trail. Every state change a recruiter or admin makes to
 * another person's data lands here (spec §6, §9).
 */
export async function audit(entry: {
  actorId?: string | null;
  companyId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  meta?: Prisma.InputJsonValue;
}) {
  try {
    await db.auditLog.create({ data: entry });
  } catch (err) {
    // Auditing must never break the user-facing action.
    console.error("[audit] failed to write entry", err);
  }
}
