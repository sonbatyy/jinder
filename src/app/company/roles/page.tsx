import type { Metadata } from "next";
import Link from "next/link";
import { requireMembership, can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { Badge, ButtonLink, Card, EmptyState, PageHeader } from "@/components/ui";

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

  return (
    <div className="space-y-5">
      <PageHeader
        title="Role accounts"
        description="Each one is its own candidate list. The browse account has no requirements and sees everyone eligible."
        action={
          can(ctx.role, "role.create") ? (
            <ButtonLink href="/company/roles/new" size="sm">
              New role account
            </ButtonLink>
          ) : null
        }
      />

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

              <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
                <Link
                  href={`/company/browse?role=${role.id}`}
                  className="rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-[var(--brand-text)]"
                >
                  Open queue
                </Link>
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
