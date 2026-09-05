import type { CompanyRole } from "@prisma/client";

/**
 * Permission catalogue and role vocabulary. Deliberately free of server-only
 * imports so client components can render the matrix and the role blurbs.
 * Enforcement still happens exclusively in lib/rbac.ts on the server.
 */
export const PERMISSIONS = {
  "company.view": ["OWNER", "HIRING_LEAD", "HIRING_MANAGER", "OBSERVER"],
  "company.edit": ["OWNER", "HIRING_LEAD"],
  "team.view": ["OWNER", "HIRING_LEAD", "HIRING_MANAGER", "OBSERVER"],
  "team.invite": ["OWNER", "HIRING_LEAD"],
  "team.changeRole": ["OWNER"],
  "team.deactivate": ["OWNER", "HIRING_LEAD"],
  "billing.view": ["OWNER", "HIRING_LEAD"],
  "billing.manage": ["OWNER"],
  "role.view": ["OWNER", "HIRING_LEAD", "HIRING_MANAGER", "OBSERVER"],
  "role.create": ["OWNER", "HIRING_LEAD", "HIRING_MANAGER"],
  "role.edit": ["OWNER", "HIRING_LEAD", "HIRING_MANAGER"],
  "candidate.view": ["OWNER", "HIRING_LEAD", "HIRING_MANAGER", "OBSERVER"],
  "candidate.swipe": ["OWNER", "HIRING_LEAD", "HIRING_MANAGER"],
  "candidate.note": ["OWNER", "HIRING_LEAD", "HIRING_MANAGER"],
  "candidate.noteRead": ["OWNER", "HIRING_LEAD", "HIRING_MANAGER"],
  "shortlist.move": ["OWNER", "HIRING_LEAD", "HIRING_MANAGER"],
  "chat.send": ["OWNER", "HIRING_LEAD", "HIRING_MANAGER"],
  "meeting.propose": ["OWNER", "HIRING_LEAD", "HIRING_MANAGER"],
  "analytics.view": ["OWNER", "HIRING_LEAD", "HIRING_MANAGER", "OBSERVER"],
} as const satisfies Record<string, readonly CompanyRole[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: CompanyRole, permission: Permission): boolean {
  return (PERMISSIONS[permission] as readonly CompanyRole[]).includes(role);
}

export const ROLE_LABELS: Record<CompanyRole, string> = {
  OWNER: "Owner",
  HIRING_LEAD: "Hiring lead",
  HIRING_MANAGER: "Hiring manager",
  OBSERVER: "Observer",
};

export const ROLE_BLURBS: Record<CompanyRole, string> = {
  OWNER: "Runs the account: billing, seats, and who is on the team.",
  HIRING_LEAD: "Oversees the hiring managers and everything they are working on. No billing.",
  HIRING_MANAGER: "Does the hiring: works roles, swipes, chats, moves people along.",
  OBSERVER: "Can look, cannot act. For a stakeholder who wants visibility.",
};
