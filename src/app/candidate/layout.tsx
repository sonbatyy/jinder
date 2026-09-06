import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { AppShell } from "@/components/app-shell";
import { boostState } from "@/lib/boost";
import { Heart } from "@/components/heart";

export default async function CandidateLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.type !== "CANDIDATE") redirect(user.type === "ADMIN" ? "/admin" : "/company/browse");

  const profile = user.candidateProfile;
  if (!profile) redirect("/login");

  const [unread, matchCount, full] = await Promise.all([
    db.notification.count({ where: { userId: user.id, readAt: null } }),
    db.match.count({ where: { candidateId: profile.id } }),
    db.candidateProfile.findUniqueOrThrow({
      where: { id: profile.id },
      select: { boostActive: true, boostUntil: true },
    }),
  ]);
  const boost = boostState(full);

  return (
    <AppShell
      unread={unread}
      userLabel={profile.fullName}
      userSub={`Profile ${profile.strengthScore}% complete`}
      userTag={
        boost.active ? (
          <>
            <Heart size={12} className="mr-1" />
            Boost · {boost.daysLeft}d left
          </>
        ) : undefined
      }
      nav={[
        { href: "/candidate/discover", label: "Discover" },
        { href: "/candidate/matches", label: "Matches", badge: matchCount },
        { href: "/candidate/profile", label: "Profile" },
        { href: "/candidate/referrals", label: "Referrals" },
        { href: "/candidate/settings", label: "Settings" },
      ]}
    >
      {children}
    </AppShell>
  );
}
