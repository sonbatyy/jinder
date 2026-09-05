import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireMembership } from "@/lib/rbac";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { CompanyOnboardingFlow } from "./flow";

export const metadata: Metadata = { title: "Set up your company" };

export default async function CompanyOnboardingPage() {
  const ctx = await requireMembership();

  // Only the owner sets the account up, because two of the three questions
  // spend money. Anybody invited later lands straight in the product.
  if (ctx.role !== "OWNER") redirect("/company/browse");

  const company = await db.company.findUniqueOrThrow({
    where: { id: ctx.company.id },
    select: { name: true },
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title={`Welcome to jinder, ${company.name}`}
        description="Three questions and you are in. You can change every answer afterwards."
      />
      <CompanyOnboardingFlow companyName={company.name} />
    </div>
  );
}
