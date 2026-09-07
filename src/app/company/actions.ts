"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { requireMembership, requireOwnedRole, requirePermission, can } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { recordSwipe, undoLastSwipe } from "@/lib/swipe";
import { slugifySkill } from "@/lib/cv/vocabulary";
import { randomBytes } from "node:crypto";
import { PLANS } from "@/lib/plans";
import { roleAllowance } from "@/lib/role-limits";
import { boostState } from "@/lib/boost";
import { notify } from "@/lib/notifications";
import type { BillingPlan, CompanyRole, PipelineStage, RemotePref, Seniority } from "@prisma/client";

export type ActionState = { error?: string; ok?: string };

// ------------------------------------------------------------ branding

/**
 * What a company has to say about itself before candidates see its cards.
 *
 * The optional-everything version produced companies called "Acme" with a
 * blank description swiping on people who had written three paragraphs about
 * themselves. If you are asking somebody to consider working for you, the
 * least you can do is say who you are.
 */
const companySchema = z.object({
  name: z.string().trim().min(2, "Company name is required"),
  website: z.string().trim().url("Website must be a full address, starting with https://"),
  industry: z.string().trim().min(2, "Say what industry you are in"),
  sizeLabel: z.string().trim().min(1, "Say roughly how big you are"),
  description: z
    .string()
    .trim()
    .min(80, "Tell candidates what you do, in at least a couple of sentences"),
  culture: z.string().trim().max(2000).default(""),
});

export async function saveCompany(_: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("company.edit");
  const parsed = companySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;

  await db.company.update({
    where: { id: ctx.company.id },
    data: {
      name: d.name,
      website: d.website || null,
      industry: d.industry,
      sizeLabel: d.sizeLabel,
      description: d.description,
      culture: d.culture,
      benefits: listOf(formData, "benefits"),
    },
  });

  await audit({
    actorId: ctx.user.id,
    companyId: ctx.company.id,
    action: "company.update",
    entityType: "Company",
    entityId: ctx.company.id,
  });
  revalidatePath("/company/settings");
  return { ok: "Company profile saved." };
}

/**
 * Upload the company logo.
 *
 * Stored in row like a candidate photo, and served through the same kind of
 * route, so nobody has to find a URL for their own logo and paste it in.
 */
export async function uploadCompanyLogo(_: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("company.edit");

  const file = formData.get("logo");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose an image first" };
  if (file.size > 2_000_000)
    return { error: `That image is ${(file.size / 1e6).toFixed(1)} MB. The limit is 2 MB.` };
  if (!["image/jpeg", "image/png", "image/webp", "image/svg+xml"].includes(file.type))
    return { error: "Logos must be a JPEG, PNG, WebP or SVG." };

  await db.company.update({
    where: { id: ctx.company.id },
    data: {
      logoData: Buffer.from(await file.arrayBuffer()),
      logoMimeType: file.type,
      logoUrl: null,
    },
  });

  await audit({
    actorId: ctx.user.id,
    companyId: ctx.company.id,
    action: "company.logo",
    entityType: "Company",
    entityId: ctx.company.id,
  });
  revalidatePath("/company/settings");
  return { ok: "Logo updated." };
}

// ------------------------------------------------------------ team & RBAC

export async function inviteMember(_: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("team.invite");
  const parsed = z
    .object({
      email: z.string().trim().toLowerCase().email("Enter a valid email"),
      name: z.string().trim().max(80).default(""),
      role: z.enum(["HIRING_LEAD", "HIRING_MANAGER", "OBSERVER"]),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const seatsUsed = await db.companyMember.count({
    where: { companyId: ctx.company.id, active: true },
  });
  if (seatsUsed >= ctx.company.seatsPurchased)
    return { error: `All ${ctx.company.seatsPurchased} seats are in use. Add a seat in billing first.` };

  const existing = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) {
    const already = await db.companyMember.findFirst({
      where: { companyId: ctx.company.id, userId: existing.id },
    });
    if (already) return { error: "That person is already on the team" };
  }

  // Phase 1: the invite creates the account directly with a temporary password.
  // Phase 2 swaps this for an emailed invite link.
  const tempPassword = randomBytes(8).toString("base64url");
  const user =
    existing ??
    (await db.user.create({
      data: {
        email: parsed.data.email,
        passwordHash: await hashPassword(tempPassword),
        type: "COMPANY",
      },
    }));

  await db.companyMember.create({
    data: {
      companyId: ctx.company.id,
      userId: user.id,
      role: parsed.data.role as CompanyRole,
      title: parsed.data.name,
      joinedAt: new Date(),
    },
  });

  await audit({
    actorId: ctx.user.id,
    companyId: ctx.company.id,
    action: "team.invite",
    entityType: "CompanyMember",
    meta: { email: parsed.data.email, role: parsed.data.role },
  });
  revalidatePath("/company/team");
  return {
    ok: existing
      ? `${parsed.data.email} was added to the team.`
      : `${parsed.data.email} was added. Temporary password: ${tempPassword}`,
  };
}

export async function changeMemberRole(formData: FormData) {
  const ctx = await requirePermission("team.changeRole");
  const memberId = String(formData.get("memberId"));
  const role = String(formData.get("role")) as CompanyRole;

  const member = await db.companyMember.findFirst({
    where: { id: memberId, companyId: ctx.company.id },
  });
  if (!member) return;

  // Never let the last owner demote themselves out of the company.
  if (member.role === "OWNER" && role !== "OWNER") {
    const owners = await db.companyMember.count({
      where: { companyId: ctx.company.id, role: "OWNER", active: true },
    });
    if (owners <= 1) return;
  }

  await db.companyMember.update({ where: { id: memberId }, data: { role } });
  await audit({
    actorId: ctx.user.id,
    companyId: ctx.company.id,
    action: "team.changeRole",
    entityType: "CompanyMember",
    entityId: memberId,
    meta: { from: member.role, to: role },
  });
  revalidatePath("/company/team");
}

export async function setMemberActive(formData: FormData) {
  const ctx = await requirePermission("team.deactivate");
  const memberId = String(formData.get("memberId"));
  const active = formData.get("active") === "true";

  const member = await db.companyMember.findFirst({
    where: { id: memberId, companyId: ctx.company.id },
  });
  if (!member) return;
  if (member.role === "OWNER" && !active) {
    const owners = await db.companyMember.count({
      where: { companyId: ctx.company.id, role: "OWNER", active: true },
    });
    if (owners <= 1) return;
  }

  // Turning somebody on takes a seat, so it has to fit inside what is paid for.
  if (active && !member.active) {
    const used = await db.companyMember.count({
      where: { companyId: ctx.company.id, active: true },
    });
    if (used >= ctx.company.seatsPurchased) return;
  }

  await db.companyMember.update({
    where: { id: memberId },
    data: { active, ...(active && !member.joinedAt ? { joinedAt: new Date() } : {}) },
  });
  await audit({
    actorId: ctx.user.id,
    companyId: ctx.company.id,
    action: active ? "team.reactivate" : "team.deactivate",
    entityType: "CompanyMember",
    entityId: memberId,
  });
  revalidatePath("/company/team");
}

// ------------------------------------------------------------ roles

const roleSchema = z.object({
  title: z.string().trim().min(2, "Choose a job title"),
  workType: z.enum(["FULL_TIME", "PART_TIME", "CONTRACT", "FREELANCE", "INTERNSHIP"]),
  description: z.string().trim().max(4000).default(""),
  seniority: z.enum(["INTERN", "JUNIOR", "MID", "SENIOR", "LEAD", "PRINCIPAL"]),
  remotePref: z.enum(["ONSITE", "HYBRID", "REMOTE", "ANY"]),
  location: z.string().trim().max(120).default(""),
  minYears: z.coerce.number().int().min(0).max(40).default(0),
  salaryMin: z.coerce.number().int().min(0).max(100_000_000).or(z.nan()).optional(),
  salaryMax: z.coerce.number().int().min(0).max(100_000_000).or(z.nan()).optional(),
  salaryCurrency: z.string().trim().min(3).max(3).default("EUR"),
  verticalId: z.string().optional(),
  status: z.enum(["DRAFT", "OPEN", "PAUSED", "CLOSED"]).default("OPEN"),
});

/**
 * The list fields post one value per entry rather than one comma separated
 * string, so a skill is whatever was picked and never whatever survived a
 * split. Object.fromEntries keeps only the last of a repeated field, which is
 * why these are read straight off the FormData instead.
 */
function listOf(formData: FormData, name: string) {
  return [
    ...new Set(
      formData
        .getAll(name)
        .map((v) => String(v).trim())
        .filter(Boolean),
    ),
  ];
}

async function syncRequirements(roleId: string, mustHaves: string[], niceToHaves: string[]) {
  await db.roleRequirement.deleteMany({ where: { roleId } });
  const entries = [
    ...mustHaves.map((name) => ({ name, mustHave: true })),
    ...niceToHaves.map((name) => ({ name, mustHave: false })),
  ];
  for (const entry of entries) {
    const slug = slugifySkill(entry.name);
    if (!slug) continue;
    const skill = await db.skill.upsert({
      where: { slug },
      create: { name: entry.name, slug },
      update: {},
    });
    await db.roleRequirement.upsert({
      where: { roleId_skillId: { roleId, skillId: skill.id } },
      create: { roleId, skillId: skill.id, mustHave: entry.mustHave, weight: entry.mustHave ? 2 : 1 },
      update: { mustHave: entry.mustHave },
    });
  }
}

export async function createRole(_: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("role.create");
  const parsed = roleSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;

  const mustHaves = listOf(formData, "mustHaves");
  const niceToHaves = listOf(formData, "niceToHaves");
  const languages = listOf(formData, "languages");
  if (mustHaves.length === 0)
    return { error: "Add at least one must have skill, otherwise the queue cannot rank anyone" };

  // The plan caps how many positions run at once. Drafts are always allowed,
  // so this never stops you writing the role down, only opening it.
  if (d.status === "OPEN") {
    const allowance = await currentRoleAllowance(ctx.company.id, ctx.company.plan);
    if (allowance.atLimit) return { error: allowance.reason };
  }

  const role = await db.role.create({
    data: {
      companyId: ctx.company.id,
      title: d.title,
      description: d.description,
      workType: d.workType,
      seniority: d.seniority as Seniority,
      remotePref: d.remotePref as RemotePref,
      location: d.location,
      minYears: d.minYears,
      salaryMin: Number.isFinite(d.salaryMin) ? d.salaryMin : null,
      salaryMax: Number.isFinite(d.salaryMax) ? d.salaryMax : null,
      salaryCurrency: d.salaryCurrency,
      verticalId: d.verticalId || null,
      languages,
      status: d.status,
    },
  });

  await syncRequirements(role.id, mustHaves, niceToHaves);
  await audit({
    actorId: ctx.user.id,
    companyId: ctx.company.id,
    action: "role.create",
    entityType: "Role",
    entityId: role.id,
  });
  revalidatePath("/company/roles");
  redirect(`/company/roles/${role.id}/queue`);
}

export async function updateRole(roleId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requireOwnedRole(roleId, "role.edit");
  const parsed = roleSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;

  const mustHaves = listOf(formData, "mustHaves");
  const niceToHaves = listOf(formData, "niceToHaves");
  const languages = listOf(formData, "languages");
  if (mustHaves.length === 0)
    return { error: "Add at least one must have skill, otherwise the queue cannot rank anyone" };

  // Reopening counts against the plan the same way creating does.
  if (d.status === "OPEN" && ctx.jobRole.status !== "OPEN") {
    const allowance = await currentRoleAllowance(ctx.company.id, ctx.company.plan);
    if (allowance.atLimit) return { error: allowance.reason };
  }

  await db.role.update({
    where: { id: roleId },
    data: {
      title: d.title,
      description: d.description,
      workType: d.workType,
      seniority: d.seniority as Seniority,
      remotePref: d.remotePref as RemotePref,
      location: d.location,
      minYears: d.minYears,
      salaryMin: Number.isFinite(d.salaryMin) ? d.salaryMin : null,
      salaryMax: Number.isFinite(d.salaryMax) ? d.salaryMax : null,
      salaryCurrency: d.salaryCurrency,
      verticalId: d.verticalId || null,
      languages,
      status: d.status,
    },
  });

  await syncRequirements(roleId, mustHaves, niceToHaves);
  await audit({
    actorId: ctx.user.id,
    companyId: ctx.company.id,
    action: "role.update",
    entityType: "Role",
    entityId: roleId,
  });
  revalidatePath(`/company/roles/${roleId}`);
  return { ok: "Role saved." };
}

/** Open roles against the plan cap, counted the same way everywhere. */
async function currentRoleAllowance(companyId: string, plan: BillingPlan) {
  const open = await db.role.count({
    where: { companyId, kind: "ROLE", status: "OPEN" },
  });
  return roleAllowance(plan, open);
}

/**
 * Delete a job.
 *
 * Closing it is almost always what you want, and it is what the form offers
 * first: a closed job keeps its matches, its conversations and its history and
 * stops receiving anybody. Deleting takes all of that with it, so it asks for
 * the title to be typed and refuses outright once anybody has matched, because
 * a conversation somebody is in the middle of is not yours alone to erase.
 */
export async function deleteRole(_: ActionState, formData: FormData): Promise<ActionState> {
  const roleId = String(formData.get("roleId"));
  const typed = String(formData.get("confirm") ?? "").trim();
  const ctx = await requireOwnedRole(roleId, "role.edit");

  if (ctx.jobRole.kind === "BROWSE")
    return { error: "The browse account is not a job and cannot be deleted." };
  if (typed.toLowerCase() !== ctx.jobRole.title.toLowerCase())
    return { error: `Type the job title exactly to confirm: ${ctx.jobRole.title}` };

  const matches = await db.match.count({ where: { roleId } });
  if (matches > 0)
    return {
      error: `${matches} ${matches === 1 ? "person has" : "people have"} matched with this job, and deleting it would erase those conversations. Close the job instead: it stops receiving anybody and keeps the history.`,
    };

  await db.role.delete({ where: { id: roleId } });
  await audit({
    actorId: ctx.user.id,
    companyId: ctx.company.id,
    action: "role.delete",
    entityType: "Role",
    entityId: roleId,
    meta: { title: ctx.jobRole.title },
  });
  revalidatePath("/company/roles");
  redirect("/company/roles");
}

// ------------------------------------------------------------ queue actions

export async function swipeCandidate(
  roleId: string,
  candidateId: string,
  direction: "RIGHT" | "LEFT",
  passReason?: string,
) {
  const ctx = await requireOwnedRole(roleId, "candidate.swipe");
  const result = await recordSwipe({
    actor: "ROLE",
    direction,
    candidateId,
    roleId,
    memberId: ctx.membership.id,
    actorUserId: ctx.user.id,
    passReason,
  });
  revalidatePath(`/company/roles/${roleId}/queue`);
  return result;
}

export async function undoQueueSwipe(roleId: string) {
  const ctx = await requireOwnedRole(roleId, "candidate.swipe");
  const result = await undoLastSwipe({ actor: "ROLE", roleId, actorUserId: ctx.user.id });
  revalidatePath("/company/browse");
  return result.undone
    ? { ok: true as const, candidateId: result.swipe.candidateId }
    : { ok: false as const, reason: result.reason };
}

export async function shortlistCandidate(roleId: string, candidateId: string, shortlisted: boolean) {
  const ctx = await requireOwnedRole(roleId, "shortlist.move");
  await db.pipelineCard.upsert({
    where: { roleId_candidateId: { roleId, candidateId } },
    create: { roleId, candidateId, shortlisted, movedById: ctx.membership.id },
    update: { shortlisted, movedById: ctx.membership.id },
  });
  await audit({
    actorId: ctx.user.id,
    companyId: ctx.company.id,
    action: shortlisted ? "pipeline.shortlist" : "pipeline.unshortlist",
    entityType: "PipelineCard",
    entityId: `${roleId}:${candidateId}`,
  });
  revalidatePath(`/company/roles/${roleId}/queue`);
  revalidatePath(`/company/roles/${roleId}/pipeline`);
  return { ok: true as const };
}

export async function moveCard(formData: FormData) {
  const roleId = String(formData.get("roleId"));
  const candidateId = String(formData.get("candidateId"));
  const stage = String(formData.get("stage")) as PipelineStage;
  const ctx = await requireOwnedRole(roleId, "shortlist.move");

  await db.pipelineCard.upsert({
    where: { roleId_candidateId: { roleId, candidateId } },
    create: { roleId, candidateId, stage, movedById: ctx.membership.id },
    update: { stage, movedById: ctx.membership.id },
  });
  await audit({
    actorId: ctx.user.id,
    companyId: ctx.company.id,
    action: "shortlist.move",
    entityType: "PipelineCard",
    entityId: `${roleId}:${candidateId}`,
    meta: { stage },
  });
  revalidatePath(`/company/roles/${roleId}/pipeline`);
}

export async function addNote(formData: FormData) {
  const roleId = String(formData.get("roleId"));
  const candidateId = String(formData.get("candidateId"));
  const body = String(formData.get("body") ?? "").trim();
  if (!body) return;
  const ctx = await requireOwnedRole(roleId, "candidate.note");

  const card = await db.pipelineCard.upsert({
    where: { roleId_candidateId: { roleId, candidateId } },
    create: { roleId, candidateId, movedById: ctx.membership.id },
    update: {},
  });
  await db.candidateNote.create({
    data: { cardId: card.id, authorId: ctx.membership.id, body },
  });
  await audit({
    actorId: ctx.user.id,
    companyId: ctx.company.id,
    action: "candidate.note",
    entityType: "PipelineCard",
    entityId: card.id,
  });
  revalidatePath(`/company/roles/${roleId}/pipeline`);
  revalidatePath(`/company/candidates/${candidateId}`);
}

/** Logs that a recruiter opened a profile, which the candidate sees as "viewed by". */
export async function recordProfileView(roleId: string, candidateId: string) {
  const ctx = await requireMembership();
  if (!can(ctx.role, "candidate.view")) return;
  const role = await db.role.findFirst({ where: { id: roleId, companyId: ctx.company.id } });
  if (!role) return;

  const recent = await db.profileView.findFirst({
    where: { roleId, candidateId, createdAt: { gt: new Date(Date.now() - 6 * 3600_000) } },
  });
  if (recent) return;
  await db.profileView.create({ data: { roleId, candidateId } });

  // The candidate is told it happened either way. Who it was is the part Boost
  // pays for, so the free version says the true thing without naming anybody.
  const candidate = await db.candidateProfile.findUnique({
    where: { id: candidateId },
    select: { userId: true, boostActive: true, boostUntil: true },
  });
  if (!candidate) return;

  const boosted = boostState(candidate).active;
  await notify({
    userId: candidate.userId,
    type: "VIEWED_BY_EMPLOYER",
    title: boosted ? `${ctx.company.name} read your profile` : "A company read your profile",
    body: boosted
      ? `They are hiring for ${role.title}.`
      : "Boost shows you which company, and which role they were filling.",
    href: "/candidate/profile",
  });
}

// ------------------------------------------------------------ billing (stub)

export async function changeSeats(formData: FormData) {
  const ctx = await requirePermission("billing.manage");
  const seats = Math.max(1, Math.min(200, Number(formData.get("seats") ?? 3)));
  const active = await db.companyMember.count({ where: { companyId: ctx.company.id, active: true } });
  if (seats < active) return;

  await db.company.update({ where: { id: ctx.company.id }, data: { seatsPurchased: seats } });
  await db.subscription.updateMany({ where: { companyId: ctx.company.id }, data: { seats } });
  await audit({
    actorId: ctx.user.id,
    companyId: ctx.company.id,
    action: "billing.seats",
    entityType: "Subscription",
    meta: { seats },
  });
  await claimWaitingSeats(ctx.company.id);
  revalidatePath("/company/billing");
  revalidatePath("/company/team");
}

export async function changePlan(formData: FormData) {
  const ctx = await requirePermission("billing.manage");
  const plan = String(formData.get("plan")) as "STARTER" | "GROWTH" | "SCALE";
  await db.company.update({ where: { id: ctx.company.id }, data: { plan } });
  await db.subscription.updateMany({ where: { companyId: ctx.company.id }, data: { plan } });
  await audit({
    actorId: ctx.user.id,
    companyId: ctx.company.id,
    action: "billing.plan",
    entityType: "Subscription",
    meta: { plan },
  });
  revalidatePath("/company/billing");
}


// ------------------------------------------------------------ checkout (mock)

/**
 * Simulated checkout.
 *
 * This is what the real Stripe integration will replace. It deliberately
 * mirrors the shape of the real thing: a subscription is created or changed,
 * an invoice is written, and the change is audited. What it does NOT do is
 * touch a card, because in production the card never reaches this server at
 * all: Stripe Checkout hosts that step and sends back a session id.
 *
 * When Stripe goes in, the body of this function becomes: create a Checkout
 * Session, redirect, and move the invoice write into the webhook handler.
 */
export async function completeMockCheckout(input: {
  plan: "FREE" | "STARTER" | "GROWTH" | "SCALE";
  seats: number;
  card: string;
}) {
  const ctx = await requirePermission("billing.manage");

  const spec = PLANS.find((p) => p.id === input.plan);
  if (!spec) return { ok: false as const, error: "Unknown plan" };

  const activeMembers = await db.companyMember.count({
    where: { companyId: ctx.company.id, active: true },
  });
  const seats = Math.max(spec.includedSeats, Math.min(200, input.seats));
  if (seats < activeMembers)
    return {
      ok: false as const,
      error: `You have ${activeMembers} active members, so you cannot drop below ${activeMembers} seats.`,
    };

  const extraSeats = Math.max(0, seats - spec.includedSeats);
  const amountCents = (spec.priceMonthly + extraSeats * spec.extraSeatPrice) * 100;

  const periodEnd = new Date();
  periodEnd.setMonth(periodEnd.getMonth() + 1);

  await db.$transaction(async (tx) => {
    await tx.company.update({
      where: { id: ctx.company.id },
      data: { plan: input.plan, seatsPurchased: seats, credits: { increment: spec.monthlyCredits } },
    });
    await tx.subscription.upsert({
      where: { companyId: ctx.company.id },
      create: {
        companyId: ctx.company.id,
        plan: input.plan,
        seats,
        status: "active",
        providerRef: `mock_sub_${Date.now()}`,
        currentPeriodEnd: periodEnd,
      },
      update: { plan: input.plan, seats, status: "active", currentPeriodEnd: periodEnd },
    });
    if (amountCents > 0) {
      await tx.invoice.create({
        data: {
          companyId: ctx.company.id,
          amountCents,
          description: `${spec.name} plan, ${seats} seats`,
          paidAt: new Date(),
        },
      });
    }
  });

  // Seats just went up, so anybody invited before there was room gets in now.
  const seated = await claimWaitingSeats(ctx.company.id);

  await audit({
    actorId: ctx.user.id,
    companyId: ctx.company.id,
    action: "billing.checkout",
    entityType: "Subscription",
    meta: { plan: input.plan, seats, amountCents, card: input.card, simulated: true },
  });

  revalidatePath("/company/billing");
  revalidatePath("/company/team");
  return { ok: true as const, amountCents, seats, seated, plan: spec.name, periodEnd: periodEnd.toISOString() };
}


// ------------------------------------------------------------ saving

/**
 * Save a candidate without a role open.
 *
 * A match needs two sides saying yes to the same role, and a candidate never
 * sees a browse account, so this cannot become a match on its own. It is an
 * honest shortlist: park somebody now, attach them to a role later, and the
 * swipe that can actually match happens then.
 *
 * Stored against the company's browse account, which exists for exactly this.
 */
export async function saveCandidate(candidateId: string, saved: boolean) {
  const ctx = await requirePermission("candidate.swipe");

  const browse = await db.role.findFirst({
    where: { companyId: ctx.company.id, kind: "BROWSE" },
    select: { id: true },
  });
  if (!browse) return { error: "This company has no browse account." };

  if (saved) {
    await db.pipelineCard.upsert({
      where: { roleId_candidateId: { roleId: browse.id, candidateId } },
      create: { roleId: browse.id, candidateId, shortlisted: true, movedById: ctx.membership.id },
      update: { shortlisted: true, movedById: ctx.membership.id },
    });
  } else {
    await db.pipelineCard.deleteMany({ where: { roleId: browse.id, candidateId } });
  }

  await audit({
    actorId: ctx.user.id,
    companyId: ctx.company.id,
    action: saved ? "candidate.save" : "candidate.unsave",
    entityType: "CandidateProfile",
    entityId: candidateId,
  });
  revalidatePath("/company/browse");
  return { ok: true as const };
}

/** Moves a saved candidate into a real role, where a match becomes possible. */
export async function addSavedToRole(candidateId: string, roleId: string) {
  const ctx = await requireOwnedRole(roleId, "candidate.swipe");
  const result = await recordSwipe({
    actor: "ROLE",
    direction: "RIGHT",
    candidateId,
    roleId,
    memberId: ctx.membership.id,
    actorUserId: ctx.user.id,
  });
  revalidatePath("/company/browse");
  return result;
}

// ------------------------------------------------------------ onboarding

const onboardingSchema = z.object({
  jobs: z
    .array(z.string().trim().min(2).max(80))
    .max(20, "Twenty positions is plenty to start with")
    .default([]),
  plan: z.enum(["FREE", "STARTER", "GROWTH", "SCALE"]),
});

/**
 * What a new company answered, written in one go.
 *
 * Positions become draft role accounts. A draft costs nothing and counts
 * against nothing, so a free account can plan five hires and open them one at
 * a time as slots come free.
 *
 * Nobody is invited here. A free account has one seat, so an invite made
 * before a plan exists could only sit and wait. Seats are bought on the plan
 * step, and the team is invited straight after, when there is room for them.
 */
export async function finishCompanyOnboarding(input: unknown) {
  const ctx = await requirePermission("billing.manage");
  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: parsed.error.issues[0].message };
  const { jobs, plan } = parsed.data;

  let created = 0;
  for (const title of jobs) {
    const exists = await db.role.findFirst({
      where: { companyId: ctx.company.id, kind: "ROLE", title },
      select: { id: true },
    });
    if (exists) continue;
    await db.role.create({
      data: { companyId: ctx.company.id, kind: "ROLE", title, status: "DRAFT" },
    });
    created += 1;
  }

  await audit({
    actorId: ctx.user.id,
    companyId: ctx.company.id,
    action: "company.onboarded",
    entityType: "Company",
    entityId: ctx.company.id,
    meta: { created, plan },
  });

  revalidatePath("/company/roles");

  // Free needs no checkout, so the account is ready as soon as this returns.
  // Anything paid goes through the same checkout the billing page uses, and
  // that is where inviting the team is offered.
  if (plan === "FREE") return { ok: true as const, created, next: "/company/roles" };

  const seats = PLANS.find((p) => p.id === plan)?.includedSeats ?? 1;
  return {
    ok: true as const,
    created,
    next: `/company/billing/checkout?plan=${plan}&seats=${seats}&from=onboarding`,
  };
}

/**
 * Let invited people in, oldest invite first, up to the seats now paid for.
 * Called after anything that can raise the seat count.
 */
export async function claimWaitingSeats(companyId: string) {
  const company = await db.company.findUniqueOrThrow({
    where: { id: companyId },
    select: { seatsPurchased: true },
  });
  const used = await db.companyMember.count({ where: { companyId, active: true } });
  const free = company.seatsPurchased - used;
  if (free <= 0) return 0;

  const waiting = await db.companyMember.findMany({
    where: { companyId, active: false, joinedAt: null },
    orderBy: { invitedAt: "asc" },
    take: free,
    select: { id: true },
  });
  if (!waiting.length) return 0;

  await db.companyMember.updateMany({
    where: { id: { in: waiting.map((m) => m.id) } },
    data: { active: true, joinedAt: new Date() },
  });
  return waiting.length;
}
