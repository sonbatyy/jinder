import type { Metadata } from "next";
import { requireMembership, can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { Alert, Badge, Card, CardHeader, PageHeader } from "@/components/ui";
import { CompanySubnav } from "@/components/company-subnav";
import { CompanyForm } from "./company-form";
import { PasswordCard } from "@/components/password-card";
import { RANKING_DISCLOSURE } from "@/lib/matching/ranking";

export const metadata: Metadata = { title: "Company settings" };

export default async function CompanySettingsPage() {
  const ctx = await requireMembership();
  const company = await db.company.findUniqueOrThrow({ where: { id: ctx.company.id } });

  const auditLogs = await db.auditLog.findMany({
    where: { companyId: company.id },
    include: { actor: { select: { email: true } } },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  return (
    <div className="space-y-6">
      <CompanySubnav />
      <PageHeader
        title="Company settings"
        description="Your branding is what candidates see on every role card."
      />

      {!can(ctx.role, "company.edit") ? (
        <Alert tone="warn">Only the owner and hiring leads can edit the company profile.</Alert>
      ) : null}

      <CompanyForm
        readOnly={!can(ctx.role, "company.edit")}
        company={{
          id: company.id,
          name: company.name,
          website: company.website ?? "",
          hasLogo: !!company.logoData,
          industry: company.industry,
          sizeLabel: company.sizeLabel,
          description: company.description,
          culture: company.culture,
          benefits: company.benefits,
        }}
      />

      <PasswordCard email={ctx.user.email} name={ctx.membership.title || ""} />

      <Card>
        <CardHeader
          title="Verification"
          description="Verified employers get noticeably better response rates."
          action={<Badge tone={company.verified ? "ok" : "warn"}>{company.verified ? "verified" : "unverified"}</Badge>}
        />
        <div className="space-y-2 p-5 text-sm text-muted">
          <p>
            Domain on file: <span className="font-mono text-text">{company.verifiedDomain ?? "none on file"}</span>
          </p>
          <p>
            Verification is a Phase 2 feature: a DNS TXT record or an email round-trip on this domain
            flips the badge. The data model and the badge are already wired.
          </p>
        </div>
      </Card>

      <Card>
        <CardHeader title="How ordering works" description="What we tell your candidates." />
        <div className="p-5">
          <Alert tone="accent">{RANKING_DISCLOSURE}</Alert>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Audit log"
          description="Every action your team takes on candidate data, most recent first."
        />
        {auditLogs.length === 0 ? (
          <p className="px-5 py-6 text-sm text-faint">Nothing logged yet.</p>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {auditLogs.map((log) => (
              <li key={log.id} className="flex flex-wrap items-center gap-3 px-5 py-2.5 text-sm">
                <span className="font-mono text-xs">{log.action}</span>
                <span className="text-muted">{log.entityType}</span>
                <span className="ml-auto text-xs text-faint">
                  {log.actor?.email ?? "system"} · {log.createdAt.toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
