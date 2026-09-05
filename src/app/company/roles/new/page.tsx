import type { Metadata } from "next";
import { requirePermission } from "@/lib/rbac";
import { db } from "@/lib/db";
import { createRole } from "../../actions";
import { PageHeader } from "@/components/ui";
import { RoleForm } from "@/components/role-form";

export const metadata: Metadata = { title: "New role account" };

export default async function NewRolePage() {
  await requirePermission("role.create");
  const verticals = await db.vertical.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="New role account"
        description="One account per open position. It only receives candidates who fit these requirements."
      />
      <RoleForm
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
          status: "OPEN",
        }}
      />
    </div>
  );
}
