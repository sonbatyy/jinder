import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { AppShell } from "@/components/app-shell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.type !== "ADMIN") redirect(user.type === "CANDIDATE" ? "/candidate/discover" : "/company");

  const [unread, openMessages] = await Promise.all([
    db.notification.count({ where: { userId: user.id, readAt: null } }),
    db.contactMessage.count({ where: { handled: false } }),
  ]);

  return (
    <AppShell
      unread={unread}
      userLabel={user.email}
      userSub="Platform admin"
      nav={[
        { href: "/admin", label: "Overview" },
        { href: "/admin/verification", label: "Verification" },
        { href: "/admin/reports", label: "Reports" },
        { href: "/admin/messages", label: "Contact inbox", badge: openMessages },
      ]}
    >
      {children}
    </AppShell>
  );
}
