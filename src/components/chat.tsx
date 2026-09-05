"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { clsx } from "clsx";
import { proposeMeeting, respondToMeeting, sendMessage } from "@/lib/chat-actions";
import { useRealtime } from "@/components/use-realtime";
import { useRouter } from "next/navigation";
import { Alert, Avatar, Badge, Button, Card, Field, Input, Select } from "@/components/ui";

export type ChatMessage = {
  id: string;
  body: string;
  type: string;
  mine: boolean;
  senderLabel: string;
  createdAt: string;
};

export type ChatMeeting = {
  id: string;
  type: string;
  scheduledAt: string;
  durationMin: number;
  location: string;
  videoUrl: string | null;
  status: string;
};

export function Chat({
  matchId,
  conversationId,
  counterpartName,
  counterpartSub,
  counterpartPhoto,
  messages,
  meetings,
  canSend,
  canPropose,
  side,
  readOnlyReason,
}: {
  matchId: string;
  conversationId: string;
  counterpartName: string;
  counterpartSub: string;
  counterpartPhoto?: string | null;
  messages: ChatMessage[];
  meetings: ChatMeeting[];
  canSend: boolean;
  canPropose: boolean;
  side: "CANDIDATE" | "COMPANY";
  readOnlyReason?: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [showScheduler, setShowScheduler] = useState(false);
  const [pending, startTransition] = useTransition();
  const listRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();

  useRealtime((event) => {
    if (
      (event.kind === "message" && event.conversationId === conversationId) ||
      (event.kind === "meeting" && event.matchId === matchId)
    ) {
      router.refresh();
    }
  });

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages.length]);

  const onSend = (formData: FormData) => {
    setError(null);
    startTransition(async () => {
      const result = await sendMessage(matchId, formData);
      if (result?.error) setError(result.error);
      else formRef.current?.reset();
    });
  };

  const onPropose = (formData: FormData) => {
    setError(null);
    startTransition(async () => {
      const result = await proposeMeeting(matchId, formData);
      if (result?.error) setError(result.error);
      else setShowScheduler(false);
    });
  };

  return (
    <Card
      style={{ height: "calc(100dvh - 13rem)" }}
      className="flex min-h-[28rem] flex-col overflow-hidden"
    >
      <header className="flex items-center gap-3 border-b border-border bg-surface-2 px-4 py-3">
        <Avatar name={counterpartName} src={counterpartPhoto} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{counterpartName}</p>
          <p className="truncate text-xs text-muted">{counterpartSub}</p>
        </div>
        {canPropose ? (
          <Button tone="neutral" size="sm" onClick={() => setShowScheduler((v) => !v)}>
            {showScheduler ? "Cancel" : "Propose a meeting"}
          </Button>
        ) : null}
      </header>

      {showScheduler ? (
        <form action={onPropose} className="grid gap-3 border-b border-border bg-surface-2 p-4 sm:grid-cols-2">
          <Field label="Type">
            <Select name="type" defaultValue="VIDEO">
              <option value="VIDEO">Video call</option>
              <option value="IN_PERSON">In person</option>
            </Select>
          </Field>
          <Field label="When" required>
            <Input name="scheduledAt" type="datetime-local" required />
          </Field>
          <Field label="Duration (min)">
            <Input name="durationMin" type="number" min={15} max={480} step={15} defaultValue={30} />
          </Field>
          <Field label="Where / link" hint="Address for in-person, or a call link.">
            <Input name="location" placeholder="12 rue de Rivoli, Paris" />
          </Field>
          <input type="hidden" name="videoUrl" value="" />
          <div className="sm:col-span-2">
            <Button type="submit" size="sm" disabled={pending}>
              Send proposal
            </Button>
          </div>
        </form>
      ) : null}

      {meetings.length ? (
        <div className="space-y-2 border-b border-border px-4 py-3">
          {meetings.map((m) => (
            <MeetingRow key={m.id} meeting={m} side={side} pending={pending} startTransition={startTransition} />
          ))}
        </div>
      ) : null}

      <div ref={listRef} className="scroll-thin flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <p className="py-8 text-center text-sm text-faint">
            You matched. Somebody has to go first, might as well be you.
          </p>
        ) : (
          messages.map((m) => <Bubble key={m.id} message={m} />)
        )}
      </div>

      <div className="border-t border-border p-3">
        {error ? (
          <div className="mb-2">
            <Alert tone="danger">{error}</Alert>
          </div>
        ) : null}
        {canSend ? (
          <form ref={formRef} action={onSend} className="flex gap-2">
            <input
              name="body"
              required
              maxLength={4000}
              autoComplete="off"
              placeholder="Write a message…"
              className="h-11 flex-1 rounded-xl border border-border bg-surface px-3 text-sm"
            />
            <Button type="submit" disabled={pending}>
              Send
            </Button>
          </form>
        ) : (
          <Alert tone="neutral">{readOnlyReason ?? "You have read only access to this conversation."}</Alert>
        )}
      </div>
    </Card>
  );
}

function Bubble({ message }: { message: ChatMessage }) {
  if (message.type === "SYSTEM" || message.type === "MEETING_PROPOSAL") {
    return (
      <p className="mx-auto max-w-md rounded-xl bg-surface-2 px-3 py-2 text-center text-xs text-muted">
        {message.body}
      </p>
    );
  }
  return (
    <div className={clsx("flex", message.mine ? "justify-end" : "justify-start")}>
      <div className="max-w-[80%]">
        {!message.mine ? (
          <p className="mb-0.5 px-1 text-[11px] text-faint">{message.senderLabel}</p>
        ) : null}
        <div
          className={clsx(
            "whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm leading-relaxed",
            message.mine
              ? "rounded-br-md bg-brand text-[var(--brand-text)]"
              : "rounded-bl-md bg-surface-2 text-text",
          )}
        >
          {message.body}
        </div>
        <p className={clsx("mt-0.5 px-1 text-[11px] text-faint", message.mine && "text-right")}>
          {new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </p>
      </div>
    </div>
  );
}

function MeetingRow({
  meeting,
  side,
  pending,
  startTransition,
}: {
  meeting: ChatMeeting;
  side: "CANDIDATE" | "COMPANY";
  pending: boolean;
  startTransition: (fn: () => void) => void;
}) {
  const when = new Date(meeting.scheduledAt);
  const tone =
    meeting.status === "CONFIRMED" ? "ok" : meeting.status === "DECLINED" ? "danger" : "warn";

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl bg-surface-2 px-3 py-2 text-sm">
      <Badge tone={tone}>{meeting.status.toLowerCase()}</Badge>
      <span className="font-medium">
        {meeting.type === "VIDEO" ? "Video call" : "In person"} · {when.toLocaleString()}
      </span>
      <span className="text-muted">{meeting.durationMin} min</span>
      {meeting.location ? <span className="text-muted">{meeting.location}</span> : null}
      {side === "CANDIDATE" && meeting.status === "PROPOSED" ? (
        <span className="ml-auto flex gap-2">
          <Button
            size="sm"
            tone="ok"
            disabled={pending}
            onClick={() => startTransition(() => void respondToMeeting(meeting.id, true))}
          >
            Accept
          </Button>
          <Button
            size="sm"
            tone="neutral"
            disabled={pending}
            onClick={() => startTransition(() => void respondToMeeting(meeting.id, false))}
          >
            Decline
          </Button>
        </span>
      ) : null}
    </div>
  );
}
