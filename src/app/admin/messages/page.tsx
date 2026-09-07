import type { Metadata } from "next";
import { db } from "@/lib/db";
import { markMessageHandled } from "../actions";
import { Badge, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { SpotMark } from "@/components/illustrations";

export const metadata: Metadata = { title: "Contact inbox" };

const TOPIC_LABELS: Record<string, string> = {
  CANDIDATE_SUPPORT: "Candidate support",
  COMPANY_SALES: "Companies and sales",
  BILLING: "Billing",
  PRIVACY: "Privacy",
  BUG: "Something broken",
  OTHER: "Other",
};

export default async function ContactInboxPage() {
  const messages = await db.contactMessage.findMany({
    orderBy: [{ handled: "asc" }, { createdAt: "desc" }],
    take: 100,
  });
  const open = messages.filter((m) => !m.handled).length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Contact inbox"
        description="Everything sent through the public contact form. Nothing here is emailed out yet, so this page is the only place it lands."
      />
      <Card>
        <CardHeader title="Messages" description={`${open} waiting on a reply`} />
        {messages.length === 0 ? (
          <div className="p-5">
            <EmptyState icon={<SpotMark kind="inbox" />} title="Nothing yet" description="Messages from the contact page appear here." />
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {messages.map((m) => (
              <li key={m.id} className="px-5 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={m.handled ? "ok" : "warn"}>{m.handled ? "handled" : "open"}</Badge>
                  <Badge tone="accent">{TOPIC_LABELS[m.topic] ?? m.topic}</Badge>
                  <span className="font-medium">{m.name}</span>
                  <a href={`mailto:${m.email}`} className="text-sm text-brand hover:underline">
                    {m.email}
                  </a>
                  {m.company ? <span className="text-sm text-muted">{m.company}</span> : null}
                  <span className="ml-auto text-xs text-faint">{m.createdAt.toLocaleString()}</span>
                </div>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">{m.body}</p>
                {m.handled && m.handledNote ? (
                  <p className="mt-2 text-sm text-faint">Resolution: {m.handledNote}</p>
                ) : !m.handled ? (
                  <form action={markMessageHandled} className="mt-3 flex gap-2">
                    <input type="hidden" name="messageId" value={m.id} />
                    <input
                      name="note"
                      placeholder="How did you handle it?"
                      className="h-9 flex-1 rounded-xl border border-border bg-surface px-3 text-sm"
                    />
                    <button
                      type="submit"
                      className="h-9 rounded-xl border border-border-strong px-3 text-sm font-medium hover:bg-surface-2"
                    >
                      Mark handled
                    </button>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
