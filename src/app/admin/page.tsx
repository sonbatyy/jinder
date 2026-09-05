import type { Metadata } from "next";
import { db } from "@/lib/db";
import { Card, CardHeader, PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "Platform overview" };

export default async function AdminOverviewPage() {
  const [candidates, companies, roles, matches, messages, unverified, openReports, lowQuality] =
    await Promise.all([
      db.candidateProfile.count(),
      db.company.count(),
      db.role.count({ where: { kind: "ROLE" } }),
      db.match.count(),
      db.message.count(),
      db.company.count({ where: { verified: false } }),
      db.report.count({ where: { resolved: false } }),
      db.candidateProfile.count({ where: { strengthScore: { lt: 50 } } }),
    ]);

  const recentAudit = await db.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
    include: { actor: { select: { email: true } }, company: { select: { name: true } } },
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Platform overview" description="Supply, demand, and anything needing a human." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Candidates", value: candidates },
          { label: "Companies", value: companies },
          { label: "Role accounts", value: roles },
          { label: "Matches", value: matches },
          { label: "Messages", value: messages },
          { label: "Unverified companies", value: unverified },
          { label: "Open reports", value: openReports },
          { label: "Profiles under 50%", value: lowQuality },
        ].map((s) => (
          <Card key={s.label} className="p-4">
            <p className="text-sm text-muted">{s.label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{s.value}</p>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader title="Recent activity" description="Platform-wide audit trail." />
        <ul className="divide-y divide-[var(--border)]">
          {recentAudit.map((log) => (
            <li key={log.id} className="flex flex-wrap items-center gap-3 px-5 py-2.5 text-sm">
              <span className="font-mono text-xs">{log.action}</span>
              <span className="text-muted">{log.entityType}</span>
              {log.company ? <span className="text-muted">· {log.company.name}</span> : null}
              <span className="ml-auto text-xs text-faint">
                {log.actor?.email ?? "system"} · {log.createdAt.toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
