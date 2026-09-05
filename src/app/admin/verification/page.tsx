import type { Metadata } from "next";
import { db } from "@/lib/db";
import { setCompanyVerified } from "../actions";
import { Badge, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Verification queue" };

export default async function VerificationPage() {
  const companies = await db.company.findMany({
    orderBy: [{ verified: "asc" }, { createdAt: "desc" }],
    include: { _count: { select: { roles: true, members: true } } },
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Verification queue"
        description="Confirm the company is real and the domain belongs to them before flipping the badge."
      />
      <Card>
        <CardHeader title="Companies" description={`${companies.length} total`} />
        {companies.length === 0 ? (
          <div className="p-5">
            <EmptyState title="No companies yet" />
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {companies.map((company) => (
              <li key={company.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-medium">{company.name}</p>
                    <Badge tone={company.verified ? "ok" : "warn"}>
                      {company.verified ? "verified" : "pending"}
                    </Badge>
                  </div>
                  <p className="truncate text-sm text-muted">
                    {company.verifiedDomain ?? "no domain"} · {company._count.roles} roles ·{" "}
                    {company._count.members} members · joined {company.createdAt.toLocaleDateString()}
                  </p>
                </div>
                <form action={setCompanyVerified}>
                  <input type="hidden" name="companyId" value={company.id} />
                  <input type="hidden" name="verified" value={company.verified ? "false" : "true"} />
                  <button
                    type="submit"
                    className="h-9 rounded-xl border border-border-strong px-3 text-sm font-medium hover:bg-surface-2"
                  >
                    {company.verified ? "Revoke" : "Verify"}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
