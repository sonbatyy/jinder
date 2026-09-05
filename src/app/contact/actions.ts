"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { audit } from "@/lib/audit";
import type { ContactTopic } from "@prisma/client";

export type ContactState = { error?: string; ok?: string };

const schema = z.object({
  name: z.string().trim().min(2, "Tell us your name"),
  email: z.string().trim().toLowerCase().email("Enter an email we can reply to"),
  company: z.string().trim().max(120).default(""),
  topic: z.enum([
    "CANDIDATE_SUPPORT",
    "COMPANY_SALES",
    "BILLING",
    "PRIVACY",
    "BUG",
    "OTHER",
  ]),
  body: z.string().trim().min(20, "A sentence or two helps us route this properly").max(4000),
  /** Honeypot. Real people leave it empty; most bots do not. */
  website: z.string().max(0).optional(),
});

export async function sendContactMessage(
  _: ContactState,
  formData: FormData,
): Promise<ContactState> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;

  // Silently accept and drop honeypot hits so a bot cannot tell it was caught.
  if (d.website) return { ok: "Thanks. We will come back to you within one working day." };

  const session = await getSession();

  // Light rate limit: three messages per address per hour.
  const recent = await db.contactMessage.count({
    where: { email: d.email, createdAt: { gt: new Date(Date.now() - 3600_000) } },
  });
  if (recent >= 3)
    return { error: "You have sent a few messages already. Give us a chance to reply first." };

  const message = await db.contactMessage.create({
    data: {
      name: d.name,
      email: d.email,
      company: d.company,
      topic: d.topic as ContactTopic,
      body: d.body,
      userId: session?.sub ?? null,
    },
  });

  await audit({
    actorId: session?.sub ?? null,
    action: "contact.received",
    entityType: "ContactMessage",
    entityId: message.id,
    meta: { topic: d.topic },
  });

  return { ok: "Thanks. We will come back to you within one working day." };
}
