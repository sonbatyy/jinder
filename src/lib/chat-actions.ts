"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "./db";
import { requireUser } from "./auth";
import { can } from "./rbac";
import { audit } from "./audit";
import { notify } from "./notifications";
import { publishMany } from "./events";

/**
 * Resolves a match the caller is allowed to see, and says which side they are
 * on. Both sides go through the same gate. There is no separate "company can read
 * anything" path.
 */
export async function loadMatchContext(matchId: string) {
  const user = await requireUser();
  const match = await db.match.findUnique({
    where: { id: matchId },
    include: {
      candidate: { include: { user: { select: { id: true } } } },
      role: { include: { company: true } },
      conversation: { include: { messages: { orderBy: { createdAt: "asc" } } } },
      meetings: { orderBy: { scheduledAt: "asc" } },
    },
  });
  if (!match) return null;

  if (user.type === "CANDIDATE") {
    if (match.candidate.userId !== user.id) return null;
    return { user, match, side: "CANDIDATE" as const, membership: null, canSend: true };
  }

  const membership = await db.companyMember.findFirst({
    where: { userId: user.id, companyId: match.role.companyId, active: true },
  });
  if (!membership) return null;
  return {
    user,
    match,
    side: "COMPANY" as const,
    membership,
    canSend: can(membership.role, "chat.send"),
  };
}

/** Every user who should be woken up by activity on this match. */
async function participants(matchId: string) {
  const match = await db.match.findUniqueOrThrow({
    where: { id: matchId },
    include: { candidate: true, role: true },
  });
  const members = await db.companyMember.findMany({
    where: { companyId: match.role.companyId, active: true },
    select: { userId: true },
  });
  return {
    match,
    candidateUserId: match.candidate.userId,
    companyUserIds: members.map((m) => m.userId),
  };
}

export async function sendMessage(matchId: string, formData: FormData) {
  const ctx = await loadMatchContext(matchId);
  if (!ctx) return { error: "Conversation not found" };
  if (!ctx.canSend) return { error: "Your role is read only on conversations" };

  const parsed = z.string().trim().min(1).max(4000).safeParse(formData.get("body"));
  if (!parsed.success) return { error: "Write something first" };
  if (!ctx.match.conversation) return { error: "Conversation not found" };

  const message = await db.message.create({
    data: {
      conversationId: ctx.match.conversation.id,
      senderId: ctx.user.id,
      body: parsed.data,
    },
  });

  const { candidateUserId, companyUserIds, match } = await participants(matchId);
  const recipients = (ctx.side === "CANDIDATE" ? companyUserIds : [candidateUserId]).filter(
    (id) => id !== ctx.user.id,
  );

  await Promise.all(
    recipients.map((userId) =>
      notify({
        userId,
        type: "NEW_MESSAGE",
        title: `New message about ${match.role.title}`,
        body: parsed.data.slice(0, 120),
        href:
          ctx.side === "CANDIDATE" ? `/company/matches/${matchId}` : `/candidate/matches/${matchId}`,
      }),
    ),
  );

  publishMany([candidateUserId, ...companyUserIds], {
    kind: "message",
    conversationId: ctx.match.conversation.id,
    messageId: message.id,
  });

  revalidatePath(`/candidate/matches/${matchId}`);
  revalidatePath(`/company/matches/${matchId}`);
  return { ok: true as const };
}

export async function markConversationRead(matchId: string) {
  const ctx = await loadMatchContext(matchId);
  if (!ctx?.match.conversation) return;
  await db.message.updateMany({
    where: {
      conversationId: ctx.match.conversation.id,
      senderId: { not: ctx.user.id },
      readAt: null,
    },
    data: { readAt: new Date() },
  });
  await db.notification.updateMany({
    where: { userId: ctx.user.id, readAt: null, href: { contains: matchId } },
    data: { readAt: new Date() },
  });
}

const meetingSchema = z.object({
  type: z.enum(["VIDEO", "IN_PERSON"]),
  scheduledAt: z.string().min(1, "Pick a date and time"),
  durationMin: z.coerce.number().int().min(15).max(480).default(30),
  location: z.string().trim().max(200).default(""),
  videoUrl: z.string().trim().url().or(z.literal("")).default(""),
});

/** Escalate a chat to a video call or an in-person meeting (spec §4). */
export async function proposeMeeting(matchId: string, formData: FormData) {
  const ctx = await loadMatchContext(matchId);
  if (!ctx) return { error: "Conversation not found" };
  if (ctx.side !== "COMPANY" || !ctx.membership || !can(ctx.membership.role, "meeting.propose"))
    return { error: "Only the hiring team can propose a meeting" };

  const parsed = meetingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const when = new Date(d.scheduledAt);
  if (Number.isNaN(when.getTime())) return { error: "That date isn't valid" };

  const meeting = await db.meeting.create({
    data: {
      matchId,
      type: d.type,
      scheduledAt: when,
      durationMin: d.durationMin,
      location: d.location,
      videoUrl: d.videoUrl || null,
      proposedBy: ctx.user.id,
    },
  });

  if (ctx.match.conversation) {
    await db.message.create({
      data: {
        conversationId: ctx.match.conversation.id,
        senderId: ctx.user.id,
        type: "MEETING_PROPOSAL",
        body:
          d.type === "VIDEO"
            ? `Proposed a video call on ${when.toLocaleString()} (${d.durationMin} min).`
            : `Proposed a meeting on ${when.toLocaleString()} at ${d.location || "our office"}.`,
      },
    });
  }

  const { candidateUserId, companyUserIds, match } = await participants(matchId);
  await db.pipelineCard.updateMany({
    where: { roleId: match.roleId, candidateId: match.candidateId },
    data: { stage: "INTERVIEW" },
  });

  await notify({
    userId: candidateUserId,
    type: "INTERVIEW_SCHEDULED",
    title: `${match.role.title}: interview proposed`,
    body: when.toLocaleString(),
    href: `/candidate/matches/${matchId}`,
  });
  publishMany([candidateUserId, ...companyUserIds], { kind: "meeting", matchId });
  await audit({
    actorId: ctx.user.id,
    companyId: match.role.companyId,
    action: "meeting.proposed",
    entityType: "Meeting",
    entityId: meeting.id,
  });

  revalidatePath(`/candidate/matches/${matchId}`);
  revalidatePath(`/company/matches/${matchId}`);
  return { ok: true as const };
}

export async function respondToMeeting(meetingId: string, accept: boolean) {
  const user = await requireUser();
  const meeting = await db.meeting.findUnique({
    where: { id: meetingId },
    include: { match: { include: { candidate: true, role: true } } },
  });
  if (!meeting) return { error: "Meeting not found" };

  const ctx = await loadMatchContext(meeting.matchId);
  if (!ctx) return { error: "Not allowed" };

  await db.meeting.update({
    where: { id: meetingId },
    data: { status: accept ? "CONFIRMED" : "DECLINED" },
  });

  const { candidateUserId, companyUserIds } = await participants(meeting.matchId);
  publishMany([candidateUserId, ...companyUserIds], { kind: "meeting", matchId: meeting.matchId });
  await audit({
    actorId: user.id,
    action: accept ? "meeting.confirmed" : "meeting.declined",
    entityType: "Meeting",
    entityId: meetingId,
  });

  revalidatePath(`/candidate/matches/${meeting.matchId}`);
  revalidatePath(`/company/matches/${meeting.matchId}`);
  return { ok: true as const };
}
