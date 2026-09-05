import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireMembership, can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { PLANS } from "@/lib/plans";
import { Alert, PageHeader } from "@/components/ui";
import { CheckoutFlow } from "./checkout-flow";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; seats?: string }>;
}) {
  const sp = await searchParams;
  const ctx = await requireMembership();

  if (!can(ctx.role, "billing.manage")) {
    return (
      <Alert tone="warn" title="Only an owner can change the plan">
        Ask whoever owns this company account to make the change.
      </Alert>
    );
  }

  const plan = PLANS.find((p) => p.id === sp.plan);
  if (!plan) notFound();

  const activeMembers = await db.companyMember.count({
    where: { companyId: ctx.company.id, active: true },
  });

  // Onboarding arrives with the seat count it worked out from the invites, so
  // the number is already right when the page opens.
  const waiting = await db.companyMember.count({
    where: { companyId: ctx.company.id, active: false, joinedAt: null },
  });
  const asked = Number(sp.seats);
  const suggestedSeats = Number.isFinite(asked) && asked > 0 ? Math.min(200, asked) : activeMembers + waiting;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Checkout"
        description={`Moving ${ctx.company.name} to the ${plan.name} plan.`}
      />
      <CheckoutFlow
        plan={{
          id: plan.id,
          name: plan.name,
          priceMonthly: plan.priceMonthly,
          includedSeats: plan.includedSeats,
          extraSeatPrice: plan.extraSeatPrice,
          monthlyCredits: plan.monthlyCredits,
          includedRoles: plan.includedRoles,
        }}
        currentPlan={ctx.company.plan}
        currentSeats={Math.max(ctx.company.seatsPurchased, suggestedSeats)}
        activeMembers={activeMembers}
      />
    </div>
  );
}
