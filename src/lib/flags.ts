/**
 * Deployment feature flags. Boost and ranking are flagged because the spec
 * requires them to be switchable per market/jurisdiction (§3, §5).
 */
const on = (v: string | undefined, fallback: boolean) =>
  v === undefined ? fallback : v === "true" || v === "1";

export const flags = {
  /** Paid candidate plan that floats likes to the top of a recruiter queue. */
  candidateBoost: on(process.env.FEATURE_CANDIDATE_BOOST, true),
  /**
   * When false, match scores are still computed and shown as advisory context
   * but queues fall back to a neutral order (newest first). Stricter
   * jurisdictions can disable automated ranking without losing matching.
   */
  ranking: on(process.env.FEATURE_RANKING, true),
} as const;
