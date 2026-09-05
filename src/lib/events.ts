import "server-only";
import { EventEmitter } from "node:events";

/**
 * In-process pub/sub backing the SSE stream for chat and match notifications.
 *
 * Single-instance only. For multi-replica deployments swap the emitter for
 * Redis pub/sub (or a WebSocket gateway) behind this same publish/subscribe
 * surface, since nothing else in the app touches it.
 */
export type RealtimeEvent =
  | { kind: "message"; conversationId: string; messageId: string }
  | { kind: "match"; matchId: string; roleTitle: string; companyName: string }
  | { kind: "notification"; notificationId: string }
  | { kind: "meeting"; matchId: string };

const globalForBus = globalThis as unknown as { jinderBus?: EventEmitter };
const bus = globalForBus.jinderBus ?? new EventEmitter();
bus.setMaxListeners(0);
if (process.env.NODE_ENV !== "production") globalForBus.jinderBus = bus;

const channel = (userId: string) => `user:${userId}`;

export function publish(userId: string, event: RealtimeEvent) {
  bus.emit(channel(userId), event);
}

export function publishMany(userIds: string[], event: RealtimeEvent) {
  for (const id of new Set(userIds)) publish(id, event);
}

export function subscribe(userId: string, handler: (event: RealtimeEvent) => void) {
  bus.on(channel(userId), handler);
  return () => bus.off(channel(userId), handler);
}
