import type { MatchScore } from "./matching/types";
import type { PublicCandidate } from "./queries";

/**
 * One person in a queue, as the browse list renders them.
 *
 * It lived in the old full width queue component, which browse replaced and
 * nothing else rendered. The shape outlived the component.
 */
export type QueueItem = {
  candidate: PublicCandidate;
  score: MatchScore;
  likedYou: boolean;
  boosted: boolean;
  matched: boolean;
  shortlisted: boolean;
  stage: string | null;
  /** Set when the list spans several jobs, so each card acts on its own. */
  roleId?: string;
  roleTitle?: string;
};
