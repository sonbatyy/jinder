import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireMembership, can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { PLANS } from "@/lib/plans";
import { PageHeader } from "@/components/ui";
import { NoAccess } from "@/components/no-access";
import { ROLE_LABELS } from "@/lib/permissions";
import { CheckoutFlow } from "./checkout-flow";
import { BackLink } from "@/components/back-link";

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
      <NoAccess
        title="Changing the plan is the owner's job"
        role={ROLE_LABELS[ctx.role]}
        body="Only the owner can move the company between plans or buy seats, because it is their card on the account. Ask them to make the change and it takes effect for everybody at once."
      />
    );
  }

  const plan = PLANS.find((p) => p.id === sp.plan);
  if (!plan) notFound();

  const activeMembers = await db.companyMember.count({
    where: { companyId: ctx.company.id, active: true },
  });

  // Onboarding arrives with the seat count for the plan it sent you here with,
  // so the number is already right when the page opens.
  const waiting = await db.companyMember.count({
    where: { companyId: ctx.company.id, active: false, joinedAt: null },
  });
  const asked = Number(sp.seats);
  const suggestedSeats = Number.isFinite(asked) && asked > 0 ? Math.min(200, asked) : activeMembers + waiting;

  return (
    <div className="mx-auto max-w-3xl">
      <BackLink href="/company/billing" label="Billing" />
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
