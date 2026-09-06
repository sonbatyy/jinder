/**
 * One reading of whether Boost is on.
 *
 * The flag and the expiry disagreed in several places: some pages trusted
 * boostActive alone, which stays true after the date passes, so an expired
 * Boost still looked live. Everything that shows or spends Boost reads this.
 */
export type BoostState = {
  active: boolean;
  until: Date | null;
  daysLeft: number;
};

export function boostState(profile: { boostActive: boolean; boostUntil: Date | null }): BoostState {
  const now = Date.now();
  const until = profile.boostUntil;
  const active = profile.boostActive && (!until || until.getTime() > now);
  const daysLeft = active && until ? Math.max(0, Math.ceil((until.getTime() - now) / 86_400_000)) : 0;
  return { active, until: active ? until : null, daysLeft };
}
