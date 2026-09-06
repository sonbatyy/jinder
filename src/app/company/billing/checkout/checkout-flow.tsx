"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { motion } from "motion/react";
import { clsx } from "clsx";
import { completeMockCheckout } from "@/app/company/actions";
import { Alert, Button, Card, CardHeader } from "@/components/ui";
import { Icon } from "@/components/icons";

type Plan = {
  id: "FREE" | "STARTER" | "GROWTH" | "SCALE";
  name: string;
  priceMonthly: number;
  includedSeats: number;
  extraSeatPrice: number;
  monthlyCredits: number;
  includedRoles: number | "unlimited";
};

/**
 * Test cards, the way Stripe's own test mode presents them. Choosing from a
 * list rather than typing a number is deliberate: a mockup should never have
 * a field a real card number could be typed into.
 */
const TEST_CARDS = [
  { id: "4242", label: "Visa ending 4242", outcome: "Succeeds", tone: "ok" as const },
  { id: "0002", label: "Visa ending 0002", outcome: "Declined", tone: "danger" as const },
  { id: "3184", label: "Visa ending 3184", outcome: "Needs 3D Secure", tone: "warn" as const },
];

const STEPS = ["Review", "Payment", "Done"] as const;

export function CheckoutFlow({
  plan,
  currentPlan,
  currentSeats,
  activeMembers,
}: {
  plan: Plan;
  currentPlan: string;
  currentSeats: number;
  activeMembers: number;
}) {
  const [step, setStep] = useState(0);
  const [seats, setSeats] = useState(Math.max(plan.includedSeats, currentSeats));
  const [card, setCard] = useState(TEST_CARDS[0].id);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{ amountCents: number; periodEnd: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const extraSeats = Math.max(0, seats - plan.includedSeats);
  const total = plan.priceMonthly + extraSeats * plan.extraSeatPrice;

  const pay = () => {
    setError(null);
    const chosen = TEST_CARDS.find((c) => c.id === card);

    // The declining cards are the point of a mock: you should be able to see
    // the unhappy paths without a real gateway.
    if (chosen?.tone === "danger") {
      setError("Your card was declined. Try a different payment method.");
      return;
    }
    if (chosen?.tone === "warn") {
      setError("This card needs 3D Secure. In production Stripe would show the bank's challenge here, then return you to this page.");
      return;
    }

    startTransition(async () => {
      const result = await completeMockCheckout({ plan: plan.id, seats, card });
      if ("error" in result && result.error) {
        setError(result.error);
        return;
      }
      if (result.ok && result.amountCents !== undefined && result.periodEnd) {
        setReceipt({ amountCents: result.amountCents, periodEnd: result.periodEnd });
        setStep(2);
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-5">
      <Alert tone="warn" title="Test mode">
        No card is charged and no real payment method is stored. This is the flow a real Stripe
        integration will slot into: the card step becomes a Stripe hosted page, and the invoice is
        written by a webhook instead of here.
      </Alert>

      {/* progress */}
      <ol className="flex items-center gap-2 text-sm" aria-label="Checkout progress">
        {STEPS.map((label, i) => (
          <li key={label} className="flex items-center gap-2">
            <span
              className={clsx(
                "grid size-7 place-items-center rounded-full text-xs font-semibold",
                i < step
                  ? "bg-[var(--tone-money-soft)] text-[var(--tone-money)]"
                  : i === step
                    ? "bg-brand text-[var(--brand-text)]"
                    : "bg-surface-2 text-faint",
              )}
            >
              {i < step ? "✓" : i + 1}
            </span>
            <span className={i === step ? "font-medium" : "text-faint"}>{label}</span>
            {i < STEPS.length - 1 ? <span aria-hidden className="mx-1 h-px w-6 bg-border" /> : null}
          </li>
        ))}
      </ol>

      {error ? <Alert tone="danger">{error}</Alert> : null}

      <motion.div
        key={step}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      >
          {step === 0 ? (
            <Card>
              <CardHeader title="Review" description="Change the seat count before you pay." />
              <div className="space-y-5 p-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold">{plan.name}</p>
                    <p className="text-sm text-muted">
                      {plan.includedRoles === "unlimited"
                        ? "Unlimited role accounts"
                        : `${plan.includedRoles} role accounts`}
                      , {plan.monthlyCredits} credits a month
                    </p>
                  </div>
                  <p className="text-2xl font-semibold tabular-nums">€{plan.priceMonthly}</p>
                </div>

                <div className="border-t border-border pt-5">
                  <label className="flex flex-wrap items-center justify-between gap-4">
                    <span>
                      <span className="font-medium">Seats</span>
                      <span className="mt-0.5 block text-sm text-muted">
                        {plan.includedSeats} included, then €{plan.extraSeatPrice} each. You have{" "}
                        {activeMembers} active {activeMembers === 1 ? "member" : "members"}.
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <Button
                        tone="neutral"
                        size="sm"
                        onClick={() => setSeats((s) => Math.max(plan.includedSeats, s - 1))}
                        aria-label="One fewer seat"
                      >
                        −
                      </Button>
                      <span className="w-10 text-center text-lg font-semibold tabular-nums">
                        {seats}
                      </span>
                      <Button
                        tone="neutral"
                        size="sm"
                        onClick={() => setSeats((s) => Math.min(200, s + 1))}
                        aria-label="One more seat"
                      >
                        +
                      </Button>
                    </span>
                  </label>
                </div>

                <dl className="space-y-2 border-t border-border pt-5 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted">{plan.name} plan</dt>
                    <dd className="tabular-nums">€{plan.priceMonthly}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted">
                      {extraSeats} extra {extraSeats === 1 ? "seat" : "seats"} × €
                      {plan.extraSeatPrice}
                    </dt>
                    <dd className="tabular-nums">€{extraSeats * plan.extraSeatPrice}</dd>
                  </div>
                  <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
                    <dt>Due today</dt>
                    <dd className="tabular-nums">€{total}</dd>
                  </div>
                </dl>

                {currentPlan !== plan.id ? (
                  <p className="text-xs text-faint">
                    You are on {currentPlan.toLowerCase()} today. Real billing would prorate the
                    unused portion; this mock charges the full period.
                  </p>
                ) : null}

                <Button size="lg" className="w-full" onClick={() => setStep(1)}>
                  Continue to payment
                </Button>
              </div>
            </Card>
          ) : null}

          {step === 1 ? (
            <Card>
              <CardHeader
                title="Payment"
                description="In production this step is hosted by Stripe, so card details never reach jinder's servers."
              />
              <div className="space-y-4 p-5">
                <p className="text-sm text-muted">
                  Pick a test card to see how each outcome behaves.
                </p>

                <div className="space-y-2">
                  {TEST_CARDS.map((c) => (
                    <label
                      key={c.id}
                      className={clsx(
                        "flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors",
                        card === c.id
                          ? "border-[var(--brand-deep)] bg-surface-2"
                          : "border-border hover:border-border-strong",
                      )}
                    >
                      <input
                        type="radio"
                        name="card"
                        value={c.id}
                        checked={card === c.id}
                        onChange={() => {
                          setCard(c.id);
                          setError(null);
                        }}
                        className="size-4 accent-[var(--brand)]"
                      />
                      <span className="grid size-9 place-items-center rounded-lg bg-surface-2 text-muted">
                        <Icon name="billing" size={18} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{c.label}</span>
                        <span
                          className={clsx(
                            "text-sm",
                            c.tone === "ok"
                              ? "text-[var(--ok)]"
                              : c.tone === "danger"
                                ? "text-[var(--danger)]"
                                : "text-[var(--warn)]",
                          )}
                        >
                          {c.outcome}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>

                <div className="flex flex-wrap gap-3 border-t border-border pt-5">
                  <Button size="lg" onClick={pay} disabled={pending}>
                    {pending ? "Processing…" : `Pay €${total}`}
                  </Button>
                  <Button tone="neutral" size="lg" onClick={() => setStep(0)} disabled={pending}>
                    Back
                  </Button>
                </div>
                <p className="text-xs text-faint">
                  Nothing is charged. The declining and 3D Secure cards exist so the unhappy paths
                  are visible without a real gateway.
                </p>
              </div>
            </Card>
          ) : null}

          {step === 2 && receipt ? (
            <Card className="p-8 text-center">
              <p className="mx-auto grid size-14 place-items-center rounded-full bg-[var(--tone-money-soft)] text-2xl text-[var(--tone-money)]">
                ✓
              </p>
              <h2 className="mt-4 text-2xl font-semibold tracking-tight">You are on {plan.name}</h2>
              <p className="mx-auto mt-2 max-w-md leading-relaxed text-muted">
                €{(receipt.amountCents / 100).toFixed(2)} for {seats} seats. Renews{" "}
                {new Date(receipt.periodEnd).toLocaleDateString()}. An invoice has been added to
                your billing page and {plan.monthlyCredits} credits were added to your balance.
              </p>
              {/*
                Inviting people belongs here rather than during signup: this is
                the first moment there are seats to put them in.
              */}
              <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-muted">
                {seats - 1 > 0
                  ? `You have ${seats - 1} spare seat${seats - 1 === 1 ? "" : "s"}. Bring the people who are hiring with you in now, and they can start working the queue today.`
                  : "Add a seat any time somebody else needs to work the queue with you."}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button onClick={() => router.push("/company/team")}>Invite your team</Button>
                <Button tone="neutral" onClick={() => router.push("/company/roles")}>
                  Open a role
                </Button>
                <Button tone="ghost" onClick={() => router.push("/company/billing")}>
                  Back to billing
                </Button>
              </div>
            </Card>
          ) : null}
      </motion.div>
    </div>
  );
}
