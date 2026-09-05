"use client";

import { useEffect, useRef } from "react";

export type RealtimeEvent =
  | { kind: "message"; conversationId: string; messageId: string }
  | { kind: "match"; matchId: string; roleTitle: string; companyName: string }
  | { kind: "notification"; notificationId: string }
  | { kind: "meeting"; matchId: string };

/**
 * Subscribes to the server-sent event stream. SSE (not WebSockets) because it
 * needs no custom server, reconnects on its own, and this app's realtime needs
 * are one directional, since writes already go through server actions.
 */
export function useRealtime(onEvent: (event: RealtimeEvent) => void) {
  const handler = useRef(onEvent);
  handler.current = onEvent;

  useEffect(() => {
    const source = new EventSource("/api/stream");
    source.onmessage = (e) => {
      try {
        handler.current(JSON.parse(e.data) as RealtimeEvent);
      } catch {
        /* ignore malformed frames */
      }
    };
    return () => source.close();
  }, []);
}
