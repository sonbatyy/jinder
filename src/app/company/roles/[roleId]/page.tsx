import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireMembership, can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { updateRole, type ActionState } from "../../actions";
import { Alert, PageHeader } from "@/components/ui";
import { RoleForm } from "@/components/role-form";
import { roleInclude } from "@/lib/queries";

export const metadata: Metadata = { title: "Edit role" };

export default async function EditRolePage({ params }: { params: Promise<{ roleId: string }> }) {
  const { roleId } = await params;
  const ctx = await requireMembership();

  const role = await db.role.findFirst({
    where: { id: roleId, companyId: ctx.company.id },
    include: roleInclude,
  });
  if (!role) notFound();

  const verticals = await db.vertical.findMany({ orderBy: { name: "asc" } });
  const action = async (state: ActionState, formData: FormData) => {
    "use server";
    return updateRole(roleId, state, formData);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        title={`Edit ${role.title}`}
        description="Changing requirements rescores the queue immediately. Nobody already matched is dropped."
      />
      {!can(ctx.role, "role.edit") ? (
        <Alert tone="warn">Your role can view this but not save changes.</Alert>
      ) : null}
      <RoleForm
        action={action}
        verticals={verticals}
        submitLabel="Save role"
        values={{
          title: role.title,
          workType: role.workType,
          description: role.description,
          seniority: role.seniority,
          remotePref: role.remotePref,
          location: role.location,
          minYears: role.minYears,
          salaryMin: role.salaryMin,
          salaryMax: role.salaryMax,
          salaryCurrency: role.salaryCurrency,
          verticalId: role.verticalId ?? "",
          languages: role.languages,
          mustHaves: role.requirements.filter((r) => r.mustHave).map((r) => r.skill.name),
          niceToHaves: role.requirements.filter((r) => !r.mustHave).map((r) => r.skill.name),
          status: role.status,
        }}
      />
    </div>
  );
}
