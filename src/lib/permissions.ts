import type { CompanyRole } from "@prisma/client";

/**
 * Permission catalogue and role vocabulary. Deliberately free of server-only
 * imports so client components can render the matrix and the role blurbs.
 * Enforcement still happens exclusively in lib/rbac.ts on the server.
 */
export const PERMISSIONS = {
  "company.view": ["OWNER", "ADMIN", "RECRUITER", "VIEWER"],
  "company.edit": ["OWNER", "ADMIN"],
  "team.view": ["OWNER", "ADMIN", "RECRUITER", "VIEWER"],
  "team.invite": ["OWNER", "ADMIN"],
  "team.changeRole": ["OWNER"],
  "team.deactivate": ["OWNER", "ADMIN"],
  "billing.view": ["OWNER", "ADMIN"],
  "billing.manage": ["OWNER"],
  "role.view": ["OWNER", "ADMIN", "RECRUITER", "VIEWER"],
  "role.create": ["OWNER", "ADMIN", "RECRUITER"],
  "role.edit": ["OWNER", "ADMIN", "RECRUITER"],
  "candidate.view": ["OWNER", "ADMIN", "RECRUITER", "VIEWER"],
  "candidate.swipe": ["OWNER", "ADMIN", "RECRUITER"],
  "candidate.note": ["OWNER", "ADMIN", "RECRUITER"],
  "candidate.noteRead": ["OWNER", "ADMIN", "RECRUITER"],
  "pipeline.move": ["OWNER", "ADMIN", "RECRUITER"],
  "chat.send": ["OWNER", "ADMIN", "RECRUITER"],
  "meeting.propose": ["OWNER", "ADMIN", "RECRUITER"],
  "analytics.view": ["OWNER", "ADMIN", "RECRUITER", "VIEWER"],
} as const satisfies Record<string, readonly CompanyRole[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: CompanyRole, permission: Permission): boolean {
  return (PERMISSIONS[permission] as readonly CompanyRole[]).includes(role);
}

export const ROLE_LABELS: Record<CompanyRole, string> = {
  OWNER: "Owner",
  ADMIN: "Admin",
  RECRUITER: "Recruiter",
  VIEWER: "Viewer",
};

export const ROLE_BLURBS: Record<CompanyRole, string> = {
  OWNER: "Full access, including billing and seats.",
  ADMIN: "Manages the team, roles and candidates. No billing.",
  RECRUITER: "Works roles and candidates. Cannot manage the team.",
  VIEWER: "Read-only. Cannot swipe, message or see internal notes.",
};
