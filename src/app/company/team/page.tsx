import type { Metadata } from "next";
import { requireMembership, can, ROLE_BLURBS, ROLE_LABELS, PERMISSIONS } from "@/lib/rbac";
import { db } from "@/lib/db";
import { Alert, Badge, Card, CardHeader, PageHeader } from "@/components/ui";
import { CompanySubnav } from "@/components/company-subnav";
import { InviteForm } from "./invite-form";
import { changeMemberRole, setMemberActive } from "../actions";
import type { CompanyRole } from "@prisma/client";

export const metadata: Metadata = { title: "Team & permissions" };

const ROLES: CompanyRole[] = ["OWNER", "HIRING_LEAD", "HIRING_MANAGER", "OBSERVER"];

export default async function TeamPage() {
  const ctx = await requireMembership();

  const members = await db.companyMember.findMany({
    where: { companyId: ctx.company.id },
    include: { user: { select: { email: true, createdAt: true } } },
    orderBy: [{ active: "desc" }, { role: "asc" }],
  });

  const seatsUsed = members.filter((m) => m.active).length;
  const seatsLeft = ctx.company.seatsPurchased - seatsUsed;
  const waiting = members.filter((m) => !m.active && !m.joinedAt).length;
  const canInvite = can(ctx.role, "team.invite");
  const canChangeRole = can(ctx.role, "team.changeRole");
  const canDeactivate = can(ctx.role, "team.deactivate");

  return (
    <div className="space-y-6">
      <CompanySubnav />
      <PageHeader
        title="Team & permissions"
        description="Permissions are enforced on the server. What someone can't do, they can't do by any route."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-sm text-muted">Seats used</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {seatsUsed} / {ctx.company.seatsPurchased}
          </p>
        </Card>
        <Card className="p-4 sm:col-span-2">
          <p className="text-sm text-muted">Your access</p>
          <p className="mt-1 font-semibold">{ROLE_LABELS[ctx.role]}</p>
          <p className="mt-0.5 text-sm text-muted">{ROLE_BLURBS[ctx.role]}</p>
        </Card>
      </div>

      {waiting > 0 ? (
        <Alert tone="warn" title={`${waiting} invited, no seat yet`}>
          They were invited before there was room for them. Add seats in{" "}
          <a href="/company/billing" className="font-medium underline">
            billing
          </a>{" "}
          and they are let in automatically, oldest invite first.
        </Alert>
      ) : null}

      {canInvite ? (
        <InviteForm seatsLeft={ctx.company.seatsPurchased - seatsUsed} />
      ) : (
        <Alert tone="neutral">Only the owner and hiring leads can invite people to the team.</Alert>
      )}

      <Card>
        <CardHeader title="Members" description={`${members.length} total`} />
        <ul className="divide-y divide-[var(--border)]">
          {members.map((member) => (
            <li key={member.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate font-medium">{member.title || member.user.email}</p>
                  {!member.active ? (
                    <Badge tone="warn">
                      {member.joinedAt ? "deactivated" : "waiting for a seat"}
                    </Badge>
                  ) : null}
                  {member.userId === ctx.user.id ? <Badge tone="accent">you</Badge> : null}
                </div>
                <p className="truncate text-sm text-muted">{member.user.email}</p>
              </div>

              {canChangeRole && member.userId !== ctx.user.id ? (
                <form action={changeMemberRole} className="flex items-center gap-1.5">
                  <input type="hidden" name="memberId" value={member.id} />
                  <select
                    name="role"
                    defaultValue={member.role}
                    className="h-8 rounded-lg border border-border bg-surface px-2 text-sm"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="h-8 rounded-lg border border-border-strong px-2.5 text-sm font-medium hover:bg-surface-2"
                  >
                    Save
                  </button>
                </form>
              ) : (
                <Badge tone={member.role === "OWNER" ? "brand" : "neutral"}>
                  {ROLE_LABELS[member.role]}
                </Badge>
              )}

              {canDeactivate && member.userId !== ctx.user.id ? (
                <form action={setMemberActive}>
                  <input type="hidden" name="memberId" value={member.id} />
                  <input type="hidden" name="active" value={member.active ? "false" : "true"} />
                  <button
                    type="submit"
                    disabled={!member.active && seatsLeft <= 0}
                    title={
                      !member.active && seatsLeft <= 0
                        ? "Every seat is in use. Add one in billing first."
                        : undefined
                    }
                    className="h-8 rounded-lg px-2.5 text-sm text-muted hover:bg-surface-2 hover:text-text disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                  >
                    {member.active ? "Deactivate" : member.joinedAt ? "Reactivate" : "Give a seat"}
                  </button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <CardHeader
          title="What each role can do"
          description="The full permission matrix, straight from the server-side definition."
        />
        <div className="scroll-thin overflow-x-auto">
          <table className="w-full min-w-[36rem] text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="px-5 py-2.5 font-medium text-muted">Permission</th>
                {ROLES.map((r) => (
                  <th key={r} className="px-3 py-2.5 text-center font-medium text-muted">
                    {ROLE_LABELS[r]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Object.entries(PERMISSIONS).map(([permission, allowed]) => (
                <tr key={permission} className="border-b border-border last:border-0">
                  <td className="px-5 py-2 font-mono text-xs">{permission}</td>
                  {ROLES.map((r) => (
                    <td key={r} className="px-3 py-2 text-center">
                      {(allowed as readonly CompanyRole[]).includes(r) ? (
                        <span className="text-[var(--ok)]">✓</span>
                      ) : (
                        <span className="text-faint">no</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
