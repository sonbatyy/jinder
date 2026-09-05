import "server-only";
import { db } from "./db";
import { AuthError, requireUser } from "./auth";
import { can, type Permission } from "./permissions";

export { PERMISSIONS, ROLE_BLURBS, ROLE_LABELS, can } from "./permissions";
export type { Permission } from "./permissions";

export type Membership = Awaited<ReturnType<typeof requireMembership>>;

/** Resolves the caller's active membership, or throws. */
export async function requireMembership() {
  const user = await requireUser();
  const membership = await db.companyMember.findFirst({
    where: { userId: user.id, active: true },
    include: { company: true },
  });
  if (!membership) throw new AuthError("Company account required", 403);
  return { user, membership, company: membership.company, role: membership.role };
}

/** Resolves membership and asserts a permission in one step. */
export async function requirePermission(permission: Permission) {
  const ctx = await requireMembership();
  if (!can(ctx.role, permission)) throw new AuthError("Your role cannot do this", 403);
  return ctx;
}

/** Asserts a role belongs to the caller's company before it is touched. */
export async function requireOwnedRole(roleId: string, permission: Permission) {
  const ctx = await requirePermission(permission);
  const role = await db.role.findFirst({ where: { id: roleId, companyId: ctx.company.id } });
  if (!role) throw new AuthError("Role not found", 404);
  return { ...ctx, jobRole: role };
}
