import type { Metadata } from "next";
import Link from "next/link";
import { requireMembership, can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { getRoleQueue } from "@/lib/queries";
import { Alert, Badge, ButtonLink, Card, CardHeader, EmptyState, PageHeader, ScoreRing } from "@/components/ui";
import { CompanySubnav } from "@/components/company-subnav";
import { RANKING_DISCLOSURE } from "@/lib/matching/ranking";
import { SpotMark } from "@/components/illustrations";

export const metadata: Metadata = { title: "Dashboard" };

export default async function CompanyDashboard() {
  const ctx = await requireMembership();
  const company = ctx.company;

  const roles = await db.role.findMany({
    where: { companyId: company.id, kind: "ROLE" },
    include: { _count: { select: { matches: true, requirements: true } }, vertical: true },
    orderBy: { createdAt: "desc" },
  });

  const [totalMatches, unreplied, seatsUsed] = await Promise.all([
    db.match.count({ where: { role: { companyId: company.id } } }),
    db.match.count({
      where: { role: { companyId: company.id }, conversation: { messages: { none: {} } } },
    }),
    db.companyMember.count({ where: { companyId: company.id, active: true } }),
  ]);

  // Queue depth per role, computed through the same engine the queue uses.
  const queues = await Promise.all(
    roles.filter((r) => r.status === "OPEN").slice(0, 6).map(async (role) => {
      const { entries } = await getRoleQueue(role.id);
      return {
        role,
        waiting: entries.length,
        liked: entries.filter((e) => e.likedAt).length,
        top: entries[0]?.score.score ?? 0,
      };
    }),
  );

  return (
    <div className="space-y-6">
      <CompanySubnav />
      <PageHeader
        title={`${company.name}`}
        description="Every open position has its own queue. Start where candidates are already waiting on you."
        action={
          can(ctx.role, "role.create") ? (
            <ButtonLink href="/company/roles/new" size="sm">
              New role account
            </ButtonLink>
          ) : null
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Open roles" value={roles.filter((r) => r.status === "OPEN").length} />
        <Stat label="Matches" value={totalMatches} />
        <Stat label="Awaiting first reply" value={unreplied} tone={unreplied > 0 ? "warn" : undefined} />
        <Stat label="Seats used" value={`${seatsUsed} / ${company.seatsPurchased}`} />
      </div>

      <p className="text-xs leading-relaxed text-faint">{RANKING_DISCLOSURE}</p>

      {!company.verified ? (
        <Alert tone="warn" title="Your company isn't verified yet">
          Candidates trust verified employers more.{" "}
          <Link href="/company/settings" className="font-medium underline">
            Verify your domain
          </Link>{" "}
          from settings. It takes a minute.
        </Alert>
      ) : null}

      <Card>
        <CardHeader
          title="Your queues"
          description="Candidates who cleared each role's bar and haven't been reviewed yet."
        />
        {queues.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<SpotMark kind="plus" />}
              title="No open roles yet"
              description="A role account holds the requirements for one position and only receives candidates who fit it."
              action={<ButtonLink href="/company/roles/new">Create your first role</ButtonLink>}
            />
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {queues.map(({ role, waiting, liked, top }) => (
              <li key={role.id}>
                <Link
                  href={`/company/browse?role=${role.id}`}
                  className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-surface-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-semibold">{role.title}</p>
                      {role.vertical ? <Badge>{role.vertical.name}</Badge> : null}
                      {liked > 0 ? <Badge tone="brand">{liked} already liked you</Badge> : null}
                    </div>
                    <p className="mt-0.5 text-sm text-muted">
                      {waiting} waiting · {role._count.matches} matches · {role._count.requirements} requirements
                    </p>
                  </div>
                  {waiting > 0 ? (
                    <ScoreRing score={top} size={44} label={`Best match ${top} out of 100`} />
                  ) : (
                    <span className="w-11 shrink-0 text-center text-xs text-faint">clear</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {ctx.role === "OBSERVER" ? (
        <Alert tone="neutral">
          You have viewer access: you can read queues, candidates and analytics, but not swipe, message
          or change anybody's status.
        </Alert>
      ) : null}
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string | number;
  tone?: "warn";
}) {
  return (
    <Card className="p-4">
      <p className="text-sm text-muted">{label}</p>
      <p
        className="mt-1 text-2xl font-semibold tabular-nums"
        style={tone === "warn" ? { color: "var(--warn)" } : undefined}
      >
        {value}
      </p>
    </Card>
  );
}
