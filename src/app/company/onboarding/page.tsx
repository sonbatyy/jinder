import type { Metadata } from "next";
import { requireMembership } from "@/lib/rbac";
import { db } from "@/lib/db";
import { ButtonLink, Card, CardHeader, PageHeader } from "@/components/ui";
import { CompanyForm } from "../settings/company-form";

export const metadata: Metadata = { title: "Set up your company" };

export default async function CompanyOnboardingPage() {
  const ctx = await requireMembership();
  const company = await db.company.findUniqueOrThrow({ where: { id: ctx.company.id } });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={`Welcome to jinder, ${company.name}`}
        description="Two steps: tell candidates who you are, then create the first role account."
      />

      <CompanyForm
        readOnly={false}
        company={{
          name: company.name,
          website: company.website ?? "",
          logoUrl: company.logoUrl ?? "",
          industry: company.industry,
          sizeLabel: company.sizeLabel,
          description: company.description,
          culture: company.culture,
          benefits: company.benefits,
        }}
      />

      <Card>
        <CardHeader
          title="Then: your first role account"
          description="One account per open position, each with its own requirements and its own queue."
        />
        <div className="flex flex-wrap gap-3 p-5">
          <ButtonLink href="/company/roles/new">Create a role account</ButtonLink>
          <ButtonLink href="/company/browse" tone="neutral">
            Look around first
          </ButtonLink>
        </div>
      </Card>
    </div>
  );
}
