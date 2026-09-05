import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { AppShell } from "@/components/app-shell";
import { ROLE_LABELS } from "@/lib/rbac";

export default async function CompanyLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.type === "CANDIDATE") redirect("/candidate/discover");
  if (user.type === "ADMIN") redirect("/admin");

  const membership = await db.companyMember.findFirst({
    where: { userId: user.id, active: true },
    include: { company: true },
  });
  if (!membership) redirect("/login");

  const [unread, matchCount] = await Promise.all([
    db.notification.count({ where: { userId: user.id, readAt: null } }),
    db.match.count({ where: { role: { companyId: membership.companyId } } }),
  ]);

  return (
    <AppShell
      unread={unread}
      userLabel={membership.title || user.email}
      userSub={`${membership.company.name} · ${ROLE_LABELS[membership.role]}`}
      // Four items, in the order a recruiter actually works: find people,
      // check the roles they belong to, answer the ones who matched. Team,
      // billing, analytics and branding live behind Company, because they are
      // set up once and then left alone.
      nav={[
        { href: "/company/browse", label: "Browse" },
        { href: "/company/roles", label: "Roles" },
        { href: "/company/matches", label: "Matches", badge: matchCount },
        { href: "/company/settings", label: "Company" },
      ]}
    >
      {children}
    </AppShell>
  );
}
