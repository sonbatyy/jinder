import type { Metadata } from "next";
import { requireMembership } from "@/lib/rbac";
import { db } from "@/lib/db";
import { getRoleQueue } from "@/lib/queries";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { CompanySubnav } from "@/components/company-subnav";

export const metadata: Metadata = { title: "Analytics" };

function hours(ms: number) {
  return Math.round((ms / 3_600_000) * 10) / 10;
}

export default async function AnalyticsPage() {
  const ctx = await requireMembership();

  const roles = await db.role.findMany({
    where: { companyId: ctx.company.id, kind: "ROLE" },
    orderBy: { createdAt: "desc" },
  });

  const perRole = await Promise.all(
    roles.map(async (role) => {
      const [surfaced, companyLikes, matches, conversations, meetings] = await Promise.all([
        getRoleQueue(role.id, { includeSwiped: true }).then((r) => r.entries.length),
        db.swipe.count({ where: { roleId: role.id, actor: "ROLE", direction: "RIGHT", undone: false } }),
        db.match.findMany({
          where: { roleId: role.id },
          include: { conversation: { include: { messages: { orderBy: { createdAt: "asc" } } } } },
        }),
        db.conversation.count({
          where: { match: { roleId: role.id }, messages: { some: {} } },
        }),
        db.meeting.count({ where: { match: { roleId: role.id } } }),
      ]);

      // Time from match to the first message, averaged.
      const responseTimes = matches
        .map((m) => {
          const first = m.conversation?.messages[0];
          return first ? first.createdAt.getTime() - m.createdAt.getTime() : null;
        })
        .filter((v): v is number => v !== null);

      return {
        role,
        surfaced,
        liked: companyLikes,
        matched: matches.length,
        replied: conversations,
        interviewed: meetings,
        avgResponseHours:
          responseTimes.length > 0
            ? hours(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
            : null,
      };
    }),
  );

  const totals = perRole.reduce(
    (acc, r) => ({
      surfaced: acc.surfaced + r.surfaced,
      liked: acc.liked + r.liked,
      matched: acc.matched + r.matched,
      replied: acc.replied + r.replied,
      interviewed: acc.interviewed + r.interviewed,
    }),
    { surfaced: 0, liked: 0, matched: 0, replied: 0, interviewed: 0 },
  );

  const seatsUsed = await db.companyMember.count({ where: { companyId: ctx.company.id, active: true } });

  return (
    <div className="space-y-6">
      <CompanySubnav />
      <PageHeader
        title="Analytics"
        description="Where candidates fall out of the funnel, per role and overall."
      />

      <Card>
        <CardHeader title="Funnel" description="All roles combined." />
        <div className="p-5">
          <Funnel
            steps={[
              { label: "Surfaced", value: totals.surfaced },
              { label: "You liked", value: totals.liked },
              { label: "Matched", value: totals.matched },
              { label: "Replied", value: totals.replied },
              { label: "Interviewing", value: totals.interviewed },
            ]}
          />
        </div>
      </Card>

      <Card>
        <CardHeader title="Per role" description={`${seatsUsed} seats in use.`} />
        {perRole.length === 0 ? (
          <div className="p-5">
            <EmptyState title="No roles yet" description="Create a role account to start collecting data." />
          </div>
        ) : (
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[46rem] text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  {["Role", "Surfaced", "Liked", "Matched", "Replied", "Interviews", "Avg. reply"].map((h) => (
                    <th key={h} className="px-5 py-2.5 font-medium text-muted">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {perRole.map((r) => (
                  <tr key={r.role.id} className="border-b border-border last:border-0">
                    <td className="px-5 py-3 font-medium">{r.role.title}</td>
                    <td className="px-5 py-3 tabular-nums">{r.surfaced}</td>
                    <td className="px-5 py-3 tabular-nums">{r.liked}</td>
                    <td className="px-5 py-3 tabular-nums">{r.matched}</td>
                    <td className="px-5 py-3 tabular-nums">{r.replied}</td>
                    <td className="px-5 py-3 tabular-nums">{r.interviewed}</td>
                    <td className="px-5 py-3 tabular-nums text-muted">
                      {r.avgResponseHours === null ? "no replies yet" : `${r.avgResponseHours} h`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function Funnel({ steps }: { steps: { label: string; value: number }[] }) {
  const max = Math.max(1, ...steps.map((s) => s.value));
  return (
    <ul className="space-y-3">
      {steps.map((step, i) => {
        const prev = i > 0 ? steps[i - 1].value : null;
        const rate = prev && prev > 0 ? Math.round((step.value / prev) * 100) : null;
        return (
          <li key={step.label}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm font-medium">{step.label}</span>
              <span className="text-sm tabular-nums">
                {step.value}
                {rate !== null ? <span className="ml-2 text-xs text-faint">{rate}% of previous</span> : null}
              </span>
            </div>
            <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-accent"
                style={{ width: `${(step.value / max) * 100}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
