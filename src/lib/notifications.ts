import "server-only";
import { db } from "./db";
import { publish } from "./events";
import type { NotificationType } from "@prisma/client";

/**
 * Creates a notification and pushes it down the user's live stream. Email/SMS
 * transports plug in here (Phase 2). The record is the source of truth.
 */
export async function notify(input: {
  userId: string;
  type: NotificationType;
  title: string;
  body?: string;
  href?: string;
}) {
  const notification = await db.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body ?? "",
      href: input.href,
    },
  });
  publish(input.userId, { kind: "notification", notificationId: notification.id });
  return notification;
}
