import "server-only";
import { db } from "./db";
import { audit } from "./audit";
import { notify } from "./notifications";
import { publishMany } from "./events";
import { scoreMatch } from "./matching/engine";
import { candidateInclude, roleInclude, toCandidateInput, toRoleInput } from "./queries";
import type { SwipeActor, SwipeDirection } from "@prisma/client";

/**
 * A discriminated union, so `matched: true` actually promises the rest.
 *
 * It used to be one shape with everything optional, which meant a caller that
 * checked `matched` still could not reach `matchId` without the compiler
 * shrugging. The names are only present on a match because there is nothing to
 * announce without one.
 */
export type SwipeResult =
  | { matched: false }
  | {
      matched: true;
      matchId: string;
      roleTitle: string;
      companyName: string;
      candidateName: string;
    };

/**
 * Records one swipe and, when both sides have said yes, opens the match and
 * its conversation. Idempotent per (actor, candidate, role) thanks to the
 * unique index, so swiping again just updates the direction.
 */
export async function recordSwipe(params: {
  actor: SwipeActor;
  direction: SwipeDirection;
  candidateId: string;
  roleId: string;
  memberId?: string | null;
  actorUserId: string;
  passReason?: string | null;
}): Promise<SwipeResult> {
  const { actor, direction, candidateId, roleId } = params;

  await db.swipe.upsert({
    where: { actor_candidateId_roleId: { actor, candidateId, roleId } },
    create: {
      actor,
      direction,
      candidateId,
      roleId,
      memberId: params.memberId ?? null,
      passReason: params.passReason ?? null,
    },
    update: {
      direction,
      undone: false,
      passReason: params.passReason ?? null,
      createdAt: new Date(),
    },
  });

  await audit({
    actorId: params.actorUserId,
    action: `swipe.${direction.toLowerCase()}`,
    entityType: "Swipe",
    entityId: `${roleId}:${candidateId}`,
    meta: { actor, passReason: params.passReason ?? null },
  });

  if (direction === "LEFT") return { matched: false };

  // A right swipe from the company also puts the candidate on the shortlist.
  if (actor === "ROLE") {
    await db.pipelineCard.upsert({
      where: { roleId_candidateId: { roleId, candidateId } },
      create: { roleId, candidateId, stage: "REVIEWING", movedById: params.memberId ?? null },
      update: {},
    });
  }

  const other = await db.swipe.findUnique({
    where: {
      actor_candidateId_roleId: {
        actor: actor === "CANDIDATE" ? "ROLE" : "CANDIDATE",
        candidateId,
        roleId,
      },
    },
  });
  if (!other || other.direction !== "RIGHT" || other.undone) return { matched: false };

  return createMatch(candidateId, roleId);
}

/** Mutual interest. Opens the match and the conversation behind it. */
export async function createMatch(candidateId: string, roleId: string): Promise<SwipeResult> {
  const existing = await db.match.findUnique({
    where: { candidateId_roleId: { candidateId, roleId } },
    include: { role: { include: { company: true } }, candidate: true },
  });
  if (existing) {
    return {
      matched: true,
      matchId: existing.id,
      roleTitle: existing.role.title,
      companyName: existing.role.company.name,
      candidateName: existing.candidate.fullName,
    };
  }

  const [candidate, role] = await Promise.all([
    db.candidateProfile.findUniqueOrThrow({ where: { id: candidateId }, include: candidateInclude }),
    db.role.findUniqueOrThrow({ where: { id: roleId }, include: roleInclude }),
  ]);
  const score = scoreMatch(toCandidateInput(candidate), toRoleInput(role));

  const match = await db.match.create({
    data: {
      candidateId,
      roleId,
      scoreAtMatch: score.score,
      conversation: { create: {} },
    },
    include: { conversation: true },
  });

  await db.pipelineCard.upsert({
    where: { roleId_candidateId: { roleId, candidateId } },
    create: { roleId, candidateId, stage: "CHATTING" },
    update: { stage: "CHATTING" },
  });

  const members = await db.companyMember.findMany({
    where: { companyId: role.companyId, active: true },
    select: { userId: true },
  });

  await notify({
    userId: candidate.userId,
    type: "NEW_MATCH",
    title: `It's a match with ${role.company.name}`,
    body: `You and the ${role.title} role liked each other. Say hello.`,
    href: `/candidate/matches/${match.id}`,
  });
  await Promise.all(
    members.map((m) =>
      notify({
        userId: m.userId,
        type: "NEW_MATCH",
        title: `New match on ${role.title}`,
        body: `${candidate.confidential ? "A confidential candidate" : candidate.fullName} matched with ${role.title}.`,
        href: `/company/matches/${match.id}`,
      }),
    ),
  );

  publishMany([candidate.userId, ...members.map((m) => m.userId)], {
    kind: "match",
    matchId: match.id,
    roleTitle: role.title,
    companyName: role.company.name,
  });

  await audit({
    companyId: role.companyId,
    action: "match.created",
    entityType: "Match",
    entityId: match.id,
    meta: { score: score.score },
  });

  return {
    matched: true,
    matchId: match.id,
    roleTitle: role.title,
    companyName: role.company.name,
    candidateName: candidate.fullName,
  };
}

/** Undo the caller's most recent swipe (spec §3). Never undoes a match. */
export async function undoLastSwipe(params: {
  actor: SwipeActor;
  candidateId?: string;
  roleId?: string;
  actorUserId: string;
}) {
  const last = await db.swipe.findFirst({
    where: {
      actor: params.actor,
      undone: false,
      ...(params.candidateId ? { candidateId: params.candidateId } : {}),
      ...(params.roleId ? { roleId: params.roleId } : {}),
    },
    orderBy: { createdAt: "desc" },
  });
  if (!last) return { undone: false as const, reason: "Nothing to undo." };

  const match = await db.match.findUnique({
    where: { candidateId_roleId: { candidateId: last.candidateId, roleId: last.roleId } },
  });
  if (match) return { undone: false as const, reason: "That one is already a match." };

  await db.swipe.delete({ where: { id: last.id } });
  await audit({
    actorId: params.actorUserId,
    action: "swipe.undo",
    entityType: "Swipe",
    entityId: last.id,
  });
  return { undone: true as const, swipe: last };
}
