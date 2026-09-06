"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "./db";
import { hashPassword, requireUser, verifyPassword } from "./auth";
import { audit } from "./audit";
import { MIN_PASSWORD_LENGTH, passwordProblem } from "./password";

export type PasswordState = { error?: string; ok?: string };

const schema = z.object({
  current: z.string().min(1, "Enter your current password"),
  next: z.string().min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`),
  confirm: z.string().min(1, "Type the new password again"),
});

/**
 * Change a password.
 *
 * The current password is required even though the session already proves who
 * you are: a session can be a borrowed laptop, and knowing the old password is
 * what separates the owner from whoever sat down after them.
 */
export async function changePassword(_: PasswordState, formData: FormData): Promise<PasswordState> {
  const user = await requireUser();
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { current, next, confirm } = parsed.data;

  if (next !== confirm) return { error: "The two new passwords do not match" };
  if (!(await verifyPassword(current, user.passwordHash)))
    return { error: "Your current password is not right" };
  if (await verifyPassword(next, user.passwordHash))
    return { error: "That is the password you already have" };

  const problem = passwordProblem(next, {
    email: user.email,
    name: user.candidateProfile?.fullName ?? "",
  });
  if (problem) return { error: problem };

  await db.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(next) },
  });
  await audit({ actorId: user.id, action: "user.password", entityType: "User", entityId: user.id });

  revalidatePath("/candidate/settings");
  revalidatePath("/company/settings");
  return { ok: "Password changed." };
}
