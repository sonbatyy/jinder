import type { Metadata } from "next";
import { clsx } from "clsx";
import { requireMembership, can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { PLANS, planById } from "@/lib/plans";
import { changeSeats } from "../actions";
import { Alert, Badge, ButtonLink, Card, CardHeader, PageHeader } from "@/components/ui";
import { CompanySubnav } from "@/components/company-subnav";
import { NoAccess } from "@/components/no-access";
import { ROLE_LABELS } from "@/lib/permissions";

export const metadata: Metadata = { title: "Billing & seats" };

export default async function BillingPage() {
  const ctx = await requireMembership();

  // A page you cannot see is still one of your pages: it keeps the nav, the
  // title and a way onward, rather than dropping you on a bare notice.
  if (!can(ctx.role, "billing.view"))
    return (
      <NoAccess
        title="Billing is not part of your access"
        role={ROLE_LABELS[ctx.role]}
        body="Only the owner and hiring leads can see what the company pays and change seats. Everything you do need is on the pages beside this one."
      />
    );

  const [subscription, invoices, seatsUsed] = await Promise.all([
    db.subscription.findUnique({ where: { companyId: ctx.company.id } }),
    db.invoice.findMany({ where: { companyId: ctx.company.id }, orderBy: { createdAt: "desc" }, take: 10 }),
    db.companyMember.count({ where: { companyId: ctx.company.id, active: true } }),
  ]);

  const plan = planById(ctx.company.plan);
  const extraSeats = Math.max(0, ctx.company.seatsPurchased - plan.includedSeats);
  const monthly = plan.priceMonthly + extraSeats * plan.extraSeatPrice;
  const canManage = can(ctx.role, "billing.manage");

  return (
    <div className="space-y-6">
      <CompanySubnav />
      <PageHeader
        title="Billing & seats"
        description="Subscription, seats, and credits for surfacing scarce profiles."
      />

      <Alert tone="neutral">
        Payments are simulated. Plan and seat changes are recorded, invoiced and audited exactly as
        they will be in production, but no card is charged. Walk the{" "}
        <strong className="text-text">checkout flow</strong> on any plan below to see the whole
        process, including a declined card and a 3D Secure challenge.
      </Alert>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-5 md:col-span-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm text-muted">Current plan</p>
              <p className="mt-1 text-2xl font-semibold">{plan.name}</p>
            </div>
            <Badge tone="ok">{subscription?.status ?? "active"}</Badge>
          </div>
          <p className="mt-4 text-3xl font-semibold tabular-nums">
            €{monthly}
            <span className="text-base font-normal text-muted"> / month</span>
          </p>
          <p className="mt-1 text-sm text-muted">
            €{plan.priceMonthly} base + {extraSeats} extra seat{extraSeats === 1 ? "" : "s"} × €
            {plan.extraSeatPrice}
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-sm text-muted">Seats</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {seatsUsed} / {ctx.company.seatsPurchased}
          </p>
          {canManage ? (
            <form action={changeSeats} className="mt-4 flex gap-2">
              <input
                name="seats"
                type="number"
                min={seatsUsed}
                max={200}
                defaultValue={ctx.company.seatsPurchased}
                className="h-9 w-24 rounded-xl border border-border bg-surface px-3 text-sm"
              />
              <button
                type="submit"
                className="h-9 rounded-xl border border-border-strong px-3 text-sm font-medium hover:bg-surface-2"
              >
                Update
              </button>
            </form>
          ) : null}
          <p className="mt-3 text-sm text-muted">
            Credits: <span className="font-semibold text-text">{ctx.company.credits}</span> · {plan.monthlyCredits}/month
            included
          </p>
        </Card>
      </div>

      <Card>
        <CardHeader title="Change plan" description="Takes effect immediately in this build." />
        <div className="grid gap-4 p-5 md:grid-cols-3">
          {PLANS.map((p) => (
            <div
              key={p.id}
              className={clsx(
                "rounded-xl border p-4",
                p.id === ctx.company.plan ? "border-brand ring-1 ring-[var(--brand)]" : "border-border",
              )}
            >
              <div className="flex items-center justify-between">
                <p className="font-semibold">{p.name}</p>
                {p.id === ctx.company.plan ? <Badge tone="brand">current</Badge> : null}
              </div>
              <p className="mt-2 text-xl font-semibold tabular-nums">€{p.priceMonthly}</p>
              <p className="text-sm text-muted">
                {p.includedSeats} seats · {p.monthlyCredits} credits ·{" "}
                {p.includedRoles === "unlimited" ? "unlimited roles" : `${p.includedRoles} roles`}
              </p>
              {canManage && p.id !== ctx.company.plan ? (
                <ButtonLink
                  href={`/company/billing/checkout?plan=${p.id}`}
                  tone="neutral"
                  size="sm"
                  className="mt-3 w-full"
                >
                  {p.priceMonthly === 0 ? `Move to ${p.name}` : `Upgrade to ${p.name}`}
                </ButtonLink>
              ) : null}
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader title="Invoices" />
        {invoices.length === 0 ? (
          <p className="px-5 py-6 text-sm text-faint">No invoices yet.</p>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {invoices.map((invoice) => (
              <li key={invoice.id} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
                <span>{invoice.description}</span>
                <span className="text-muted">{invoice.createdAt.toLocaleDateString()}</span>
                <span className="font-medium tabular-nums">
                  €{(invoice.amountCents / 100).toFixed(2)}
                </span>
                <Badge tone={invoice.paidAt ? "ok" : "warn"}>{invoice.paidAt ? "paid" : "due"}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
