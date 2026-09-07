"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession, hashPassword, verifyPassword } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { computeStrength } from "@/lib/profile-strength";
import { notifyReferralSignup } from "@/lib/referrals";
import { MIN_PASSWORD_LENGTH, passwordProblem } from "@/lib/password";
import { randomBytes } from "node:crypto";

export type FormState = { error?: string; ok?: boolean };

const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address");

/**
 * Login accepts a plain username as well as an email, so short demo accounts
 * work. Signup still requires a real address, because that is the only way we
 * can ever reach somebody.
 */
const identifierSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Enter your email or username");

/**
 * Usernames. Lowercase, letters, digits, dots, dashes and underscores, because
 * anything else is a support ticket waiting to happen. Reserved words are the
 * ones that would read as RCRUT speaking rather than a person.
 */
const RESERVED = new Set([
  "admin", "administrator", "rcrut", "recruit", "support", "help", "root", "system",
  "moderator", "staff", "team", "official", "security", "billing", "api",
]);

const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Usernames are at least 3 characters")
  .max(24, "Usernames are at most 24 characters")
  .regex(/^[a-z0-9._-]+$/, "Usernames use letters, numbers, dots, dashes and underscores")
  .regex(/^[a-z0-9]/, "Usernames start with a letter or a number")
  .refine((v) => !RESERVED.has(v), "That username is reserved");

/** True when nobody has it. Checked before the account is created. */
async function usernameTaken(username: string) {
  return !!(await db.user.findFirst({
    where: { OR: [{ username }, { email: username }] },
    select: { id: true },
  }));
}
/**
 * Signup only. Login deliberately keeps no policy at all: judging the password
 * somebody already has locks out every account created under an older rule,
 * including the demo ones.
 */
const passwordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`);

/** The full policy, which needs the email and name the browser also checked against. */
function rejectWeakPassword(password: string, context: { email: string; name: string }) {
  const problem = passwordProblem(password, context);
  return problem ? { error: problem } : null;
}

function slugify(value: string) {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "company"
  );
}

function referralCode() {
  return randomBytes(4).toString("hex").toUpperCase();
}

// ------------------------------------------------------------ signup

const candidateSignup = z.object({
  fullName: z.string().trim().min(2, "Tell us your name"),
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
  consent: z.literal("on", { message: "You must accept the terms to continue" }),
  referral: z.string().trim().optional(),
});

export async function signUpCandidate(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = candidateSignup.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { fullName, username, email, password, referral } = parsed.data;

  const weak = rejectWeakPassword(password, { email, name: fullName });
  if (weak) return weak;

  if (await usernameTaken(username)) return { error: "That username is taken" };

  if (await db.user.findUnique({ where: { email } }))
    return { error: "An account with that email already exists" };

  // Check the code before the account exists. Silently dropping a mistyped one
  // is how a referral ends up looking like it worked when it never did.
  if (referral && !(await db.candidateProfile.findUnique({ where: { referralCode: referral.toUpperCase() } })))
    return { error: "That referral code does not match anybody. Check it, or leave it blank." };

  const strength = computeStrength({
    headline: "",
    bio: "",
    hasPhoto: false,
    location: "",
    seniority: null,
    salaryMin: null,
    desiredRoles: [],
    skillCount: 0,
    experienceCount: 0,
    educationCount: 0,
    certificationCount: 0,
    languageCount: 0,
    linkCount: 0,
  });

  const user = await db.user.create({
    data: {
      email,
      username,
      passwordHash: await hashPassword(password),
      type: "CANDIDATE",
      candidateProfile: {
        create: { fullName, strengthScore: strength.score, referralCode: referralCode() },
      },
      consents: {
        create: [
          { kind: "TERMS", granted: true },
          { kind: "DATA_PROCESSING", granted: true },
          { kind: "AI_RANKING_DISCLOSURE", granted: true },
        ],
      },
    },
  });

  // Referral attribution. The reward lands once the referee qualifies, and the
  // referrer is told the moment somebody joins, so the wait is visible rather
  // than silent on both sides.
  if (referral) {
    const referrer = await db.candidateProfile.findUnique({
      where: { referralCode: referral.toUpperCase() },
    });
    if (referrer && referrer.userId !== user.id) {
      await db.referral.create({
        data: { referrerId: referrer.userId, refereeId: user.id, code: referral.toUpperCase() },
      });
      await notifyReferralSignup(referrer.userId, fullName);
    }
  }

  await audit({ actorId: user.id, action: "user.signup", entityType: "User", entityId: user.id, meta: { type: "CANDIDATE" } });
  await createSession(user.id, "CANDIDATE");
  redirect("/candidate/onboarding");
}

const companySignup = z.object({
  fullName: z.string().trim().min(2, "Tell us your name"),
  username: usernameSchema,
  companyName: z.string().trim().min(2, "Enter your company name"),
  email: emailSchema,
  password: passwordSchema,
  consent: z.literal("on", { message: "You must accept the terms to continue" }),
});

export async function signUpCompany(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = companySignup.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { fullName, username, companyName, email, password } = parsed.data;

  const weak = rejectWeakPassword(password, { email, name: `${fullName} ${companyName}` });
  if (weak) return weak;

  if (await usernameTaken(username)) return { error: "That username is taken" };

  if (await db.user.findUnique({ where: { email } }))
    return { error: "An account with that email already exists" };

  let slug = slugify(companyName);
  if (await db.company.findUnique({ where: { slug } })) slug = `${slug}-${randomBytes(2).toString("hex")}`;

  const user = await db.user.create({
    data: {
      email,
      username,
      passwordHash: await hashPassword(password),
      type: "COMPANY",
      consents: {
        create: [
          { kind: "TERMS", granted: true },
          { kind: "DATA_PROCESSING", granted: true },
        ],
      },
    },
  });

  const company = await db.company.create({
    data: {
      name: companyName,
      slug,
      verifiedDomain: email.split("@")[1],
      plan: "FREE",
      seatsPurchased: 1,
      subscription: { create: { plan: "FREE", seats: 1 } },
      members: {
        create: { userId: user.id, role: "OWNER", title: fullName, joinedAt: new Date() },
      },
    },
  });

  // Every company starts with a browse account so it can look around before
  // writing its first role.
  await db.role.create({
    data: {
      companyId: company.id,
      kind: "BROWSE",
      title: "Open browse",
      status: "OPEN",
      description: "No requirements set, so it sees every eligible candidate.",
    },
  });

  await audit({ actorId: user.id, companyId: company.id, action: "company.created", entityType: "Company", entityId: company.id });
  await createSession(user.id, "COMPANY");
  redirect("/company/onboarding");
}

// ------------------------------------------------------------ login / logout

export async function logIn(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = z
    .object({ email: identifierSchema, password: z.string().min(1, "Enter your password") })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  // Either identifier reaches the same account.
  const identifier = parsed.data.email;
  const user = await db.user.findFirst({
    where: { OR: [{ email: identifier }, { username: identifier }] },
  });
  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash)))
    return { error: "Email or password is incorrect" };
  if (user.status !== "ACTIVE") return { error: "That account is not active" };

  await createSession(user.id, user.type);
  await audit({ actorId: user.id, action: "user.login", entityType: "User", entityId: user.id });

  // Recruiters land on browse, not on a dashboard. The first thing you want
  // on opening a hiring tool is people, not a summary of yesterday.
  redirect(
    user.type === "CANDIDATE"
      ? "/candidate/discover"
      : user.type === "ADMIN"
        ? "/admin"
        : "/company/browse",
  );
}

export async function logOut() {
  await destroySession();
  redirect("/");
}
