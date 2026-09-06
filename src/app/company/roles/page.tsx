import type { Metadata } from "next";
import Link from "next/link";
import { requireMembership, can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { roleAllowance } from "@/lib/role-limits";
import { Alert, Badge, ButtonLink, Card, EmptyState, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Roles" };

export default async function RolesPage() {
  const ctx = await requireMembership();
  const roles = await db.role.findMany({
    where: { companyId: ctx.company.id },
    include: {
      vertical: true,
      _count: { select: { matches: true, requirements: true, pipelineCards: true } },
    },
    orderBy: [{ kind: "asc" }, { createdAt: "desc" }],
  });

  const allowance = roleAllowance(
    ctx.company.plan,
    roles.filter((r) => r.kind === "ROLE" && r.status === "OPEN").length,
  );
  const canCreate = can(ctx.role, "role.create");

  return (
    <div className="space-y-5">
      <PageHeader
        title="Role accounts"
        description="Each one is its own candidate list. The browse account has no requirements and sees everyone eligible."
        action={
          canCreate ? (
            <ButtonLink
              href="/company/roles/new"
              size="sm"
              tone={allowance.atLimit ? "neutral" : "brand"}
            >
              {allowance.atLimit ? "New role, as a draft" : "New role account"}
            </ButtonLink>
          ) : null
        }
      />

      {canCreate ? (
        allowance.atLimit ? (
          <Alert tone="warn" title={`${allowance.open} of ${allowance.limit} open roles used`}>
            {allowance.plan.name} runs {allowance.limit} position
            {allowance.limit === 1 ? "" : "s"} at a time. Close or pause one to free the slot, or{" "}
            <Link href="/company/billing" className="font-medium underline">
              move up a plan
            </Link>{" "}
            to run more at once. Drafts do not count, so you can still write the next one down.
          </Alert>
        ) : (
          <p className="text-sm text-muted">{allowance.reason}</p>
        )
      ) : null}

      {roles.length === 0 ? (
        <EmptyState title="No roles yet" description="Create your first role account to start receiving candidates." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {roles.map((role) => (
            <Card key={role.id} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate font-semibold">{role.title}</h2>
                  <p className="mt-0.5 truncate text-sm text-muted">
                    {[role.location, role.remotePref.toLowerCase(), role.seniority.toLowerCase()]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <Badge tone={role.status === "OPEN" ? "ok" : role.status === "DRAFT" ? "warn" : "neutral"}>
                  {role.status.toLowerCase()}
                </Badge>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {role.kind === "BROWSE" ? <Badge tone="accent">browse account</Badge> : null}
                {role.vertical ? <Badge tone="brand">{role.vertical.name}</Badge> : null}
                <Badge>{role._count.requirements} requirements</Badge>
                <Badge>{role._count.matches} matches</Badge>
                <Badge>{role._count.pipelineCards} shortlisted</Badge>
              </div>

              {/*
                The button matches the badge. A draft has no queue, so offering
                to open one was a link to a dead end and a card that contradicted
                itself.
              */}
              <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
                {role.status === "OPEN" ? (
                  <Link
                    href={`/company/browse?role=${role.id}`}
                    className="rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-[var(--brand-text)]"
                  >
                    Open queue
                  </Link>
                ) : (
                  <Link
                    href={`/company/roles/${role.id}`}
                    className="rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-[var(--brand-text)]"
                  >
                    {role.status === "DRAFT" ? "Finish and open" : "Reopen this role"}
                  </Link>
                )}
                <Link
                  href={`/company/roles/${role.id}/pipeline`}
                  className="rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium hover:bg-surface-2"
                >
                  Shortlist
                </Link>
                {can(ctx.role, "role.edit") ? (
                  <Link
                    href={`/company/roles/${role.id}`}
                    className="rounded-lg px-3 py-1.5 text-sm font-medium text-muted hover:bg-surface-2 hover:text-text"
                  >
                    Edit
                  </Link>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
