import type { Metadata } from "next";
import { db } from "@/lib/db";
import { resolveReport } from "../actions";
import { Badge, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { SpotMark } from "@/components/illustrations";

export const metadata: Metadata = { title: "Reports" };

export default async function ReportsPage() {
  const reports = await db.report.findMany({ orderBy: [{ resolved: "asc" }, { createdAt: "desc" }] });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports"
        description="Blocked and reported users land here. Every resolution is written to the audit log."
      />
      <Card>
        <CardHeader title="Queue" description={`${reports.filter((r) => !r.resolved).length} open`} />
        {reports.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={<SpotMark kind="clock" />} title="Nothing reported" description="A quiet moderation queue is a good sign." />
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {reports.map((report) => (
              <li key={report.id} className="px-5 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={report.resolved ? "ok" : "warn"}>
                    {report.resolved ? "resolved" : "open"}
                  </Badge>
                  <span className="font-medium">{report.reason}</span>
                  <span className="text-sm text-muted">
                    {report.targetType} · {report.targetId}
                  </span>
                  <span className="ml-auto text-xs text-faint">
                    {report.createdAt.toLocaleString()}
                  </span>
                </div>
                {report.details ? <p className="mt-1 text-sm text-muted">{report.details}</p> : null}
                {!report.resolved ? (
                  <form action={resolveReport} className="mt-3 flex gap-2">
                    <input type="hidden" name="reportId" value={report.id} />
                    <input
                      name="note"
                      placeholder="What did you do about it?"
                      className="h-9 flex-1 rounded-xl border border-border bg-surface px-3 text-sm"
                    />
                    <button
                      type="submit"
                      className="h-9 rounded-xl border border-border-strong px-3 text-sm font-medium hover:bg-surface-2"
                    >
                      Resolve
                    </button>
                  </form>
                ) : report.resolvedNote ? (
                  <p className="mt-1 text-sm text-faint">Resolution: {report.resolvedNote}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
