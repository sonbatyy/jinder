import "server-only";
import { db } from "./db";
import { VIEW_WINDOW_DAYS } from "./boost-benefits";

/**
 * Who opened your profile, and how much of that you are allowed to see.
 *
 * Free tells you it happened and how often, which is true and useful on its
 * own. Boost tells you who, which is the part worth paying for: knowing a
 * fintech in Berlin read you twice this week is the difference between hoping
 * and knowing. Nothing here is invented for the paywall, the views are real
 * events already recorded when a company opens a card.
 */
export { VIEW_WINDOW_DAYS };

export type ProfileViewSummary = {
  total: number;
  companies: number;
  /** Populated only when Boost is on. */
  detail: { company: string; role: string; logoUrl: string | null; at: Date }[];
};

export async function profileViewsFor(
  candidateId: string,
  boosted: boolean,
): Promise<ProfileViewSummary> {
  const since = new Date(Date.now() - VIEW_WINDOW_DAYS * 86_400_000);

  const views = await db.profileView.findMany({
    where: { candidateId, createdAt: { gte: since } },
    include: { role: { select: { title: true, company: { select: { name: true, logoUrl: true } } } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const companies = new Set(views.map((v) => v.role.company.name));

  return {
    total: views.length,
    companies: companies.size,
    detail: boosted
      ? views.slice(0, 20).map((v) => ({
          company: v.role.company.name,
          role: v.role.title,
          logoUrl: v.role.company.logoUrl,
          at: v.createdAt,
        }))
      : [],
  };
}
