/**
 * The benefits companies actually list, as a starting point.
 *
 * Suggestions rather than a fixed list: every company has one nobody else
 * offers, so free text is always accepted. What this buys is consistency on
 * the common ones, so "4 day week" and "Four-day week" stop being two
 * different chips on two different cards.
 */
export const BENEFITS: string[] = [
  "Four day week", "Fully remote", "Hybrid, two days in", "Flexible hours", "Unlimited holiday",
  "25 days holiday", "30 days holiday", "Learning budget", "Conference budget", "Home office budget",
  "Private health insurance", "Dental cover", "Mental health support", "Gym membership",
  "Real parental leave", "Enhanced maternity and paternity", "Childcare support", "Fertility support",
  "Pension matching", "Share options", "Annual bonus", "Profit sharing", "Referral bonus",
  "Relocation support", "Visa sponsorship", "Company laptop of your choice", "Commuter allowance",
  "Cycle to work", "Free lunch", "Team offsites", "Sabbatical after four years", "Volunteering days",
  "No meeting Wednesdays", "Support week rotation", "Four day summer Fridays", "Paid overtime",
];

/** Ranked suggestions. Prefix beats contains, an empty box shows the lot. */
export function searchBenefits(query: string, limit = 8): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return BENEFITS.slice(0, limit);

  const startsWith: string[] = [];
  const contains: string[] = [];
  for (const name of BENEFITS) {
    const lower = name.toLowerCase();
    if (lower.startsWith(q)) startsWith.push(name);
    else if (lower.includes(q)) contains.push(name);
  }
  return [...startsWith, ...contains].slice(0, limit);
}
