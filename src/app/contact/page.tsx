import type { Metadata } from "next";
import { PublicFooter, PublicNav } from "@/components/public-chrome";
import { appHome } from "@/lib/app-home";
import { InlineLink, MarketingHero, Section, WashBand } from "@/components/marketing";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Talk to the RCRUT team about your account, your hiring, billing, or your data.",
};

const CHANNELS = [
  {
    title: "Candidate support",
    body: "Your profile, a match, a conversation, or a CV import that went wrong.",
  },
  {
    title: "Companies and sales",
    body: "Seats, role accounts, or a walkthrough before you commit. Mention how many roles you are hiring for.",
  },
  { title: "Billing", body: "Invoices, seats, credits, or a charge you do not recognise." },
  {
    title: "Privacy and your data",
    body: "Export or deletion, though you can do both yourself from settings without asking us.",
  },
];

export default async function ContactPage() {
  const signedInAs = await appHome();

  return (
    <div className="flex min-h-screen flex-col">
      <PublicNav signedInAs={signedInAs ?? undefined} />
      <main className="flex-1">
        <MarketingHero
          compact
          eyebrow="Contact"
          title="Talk to a person."
          lede="A real person reads every message. We aim to reply within one working day, and we tell you if something will take longer."
        />

        <Section title="Send us a message" tight flush>
          <div className="grid gap-14 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
            <ContactForm />

            <aside className="space-y-8">
              <div>
                <h3 className="font-semibold">Pick the right topic</h3>
                <ul className="mt-4 space-y-4">
                  {CHANNELS.map((c) => (
                    <li key={c.title}>
                      <p className="text-sm font-medium">{c.title}</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-muted">{c.body}</p>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-border pt-6">
                <h3 className="font-semibold">Faster than writing to us</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Most questions are already answered in the{" "}
                  <InlineLink href="/help">help centre</InlineLink>.
                </p>
              </div>

              <div className="border-t border-border pt-6">
                <h3 className="font-semibold">Something urgent</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Reporting abuse, a fake employer or a safety concern? Say so in the first line and
                  it jumps the queue.
                </p>
              </div>
            </aside>
          </div>
        </Section>

        <WashBand
          stats={[
            { big: "1", small: "working day, which is what we aim to reply within" },
            { big: "0", small: "ticket numbers. A person reads it and a person answers" },
            { big: "24h", small: "or sooner for anything about safety" },
          ]}
        />
      </main>
      <PublicFooter />
    </div>
  );
}
