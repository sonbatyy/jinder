import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/lib/rbac";
import { db } from "@/lib/db";
import { roleAllowance } from "@/lib/role-limits";
import { createRole } from "../../actions";
import { Alert, PageHeader } from "@/components/ui";
import { RoleForm } from "@/components/role-form";
import { BackLink } from "@/components/back-link";

export const metadata: Metadata = { title: "New role account" };

export default async function NewRolePage() {
  const ctx = await requirePermission("role.create");
  const [verticals, open] = await Promise.all([
    db.vertical.findMany({ orderBy: { name: "asc" } }),
    db.role.count({ where: { companyId: ctx.company.id, kind: "ROLE", status: "OPEN" } }),
  ]);
  const allowance = roleAllowance(ctx.company.plan, open);

  return (
    <div className="mx-auto max-w-3xl">
      <BackLink href="/company/roles" label="All jobs" />
      <PageHeader
        title="New role account"
        description="One account per open position. It only receives candidates who fit these requirements."
      />
      {allowance.atLimit ? (
        <div className="mb-5">
          <Alert
            tone="warn"
            title={
              allowance.limit === 1
                ? `Your one open role on ${allowance.plan.name} is in use`
                : `All ${allowance.limit} open roles on ${allowance.plan.name} are in use`
            }
          >
            Write this one down anyway. It saves as a draft, keeps its requirements, and opens the
            moment you close another role or{" "}
            <Link href="/company/billing" className="font-medium underline">
              move up a plan
            </Link>
            .
          </Alert>
        </div>
      ) : null}

      <RoleForm
        openBlocked={allowance.atLimit}
        action={createRole}
        verticals={verticals}
        submitLabel="Create role account"
        values={{
          title: "",
          workType: "FULL_TIME",
          description: "",
          seniority: "MID",
          remotePref: "ANY",
          location: "",
          minYears: 0,
          salaryMin: null,
          salaryMax: null,
          salaryCurrency: "EUR",
          verticalId: "",
          languages: [],
          mustHaves: [],
          niceToHaves: [],
          status: allowance.atLimit ? "DRAFT" : "OPEN",
        }}
      />
    </div>
  );
}
