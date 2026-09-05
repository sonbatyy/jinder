import { flags } from "../flags";
import type { MatchScore } from "./types";

export type Sortable = {
  score: MatchScore;
  boosted: boolean;
  likedAt: Date | null;
  createdAt: Date;
  strengthScore: number;
};

export type SortMode = "recommended" | "score" | "newest" | "strength";

export const SORT_MODES: { value: SortMode; label: string; hint: string }[] = [
  { value: "recommended", label: "Recommended", hint: "assisted by AI default order" },
  { value: "score", label: "Match score", hint: "Highest score first" },
  { value: "newest", label: "Newest", hint: "Most recently added first" },
  { value: "strength", label: "Profile strength", hint: "Most complete profiles first" },
];

/**
 * Ranking is deliberately a separate step from matching (spec §5). Turning
 * `flags.ranking` off leaves matching and explanations intact but drops the
 * queue back to a neutral, manual order.
 *
 * The recruiter's explicit choice always wins over the default.
 */
export function rank<T extends Sortable>(items: T[], mode: SortMode = "recommended"): T[] {
  const sorted = [...items];
  const effective = mode === "recommended" && !flags.ranking ? "newest" : mode;

  switch (effective) {
    case "newest":
      sorted.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      break;
    case "strength":
      sorted.sort((a, b) => b.strengthScore - a.strengthScore);
      break;
    case "score":
      sorted.sort((a, b) => b.score.score - a.score.score);
      break;
    case "recommended":
    default:
      sorted.sort((a, b) => {
        // Boosted likes float to the top of the queue (paid feature, §3).
        if (a.boosted !== b.boosted) return a.boosted ? -1 : 1;
        // Candidates who already liked the role come before cold profiles.
        const aLiked = a.likedAt ? 1 : 0;
        const bLiked = b.likedAt ? 1 : 0;
        if (aLiked !== bLiked) return bLiked - aLiked;
        return b.score.score - a.score.score;
      });
  }
  return sorted;
}

/** Copy shown next to any assisted by AI ordering (spec §6 transparency). */
export const RANKING_DISCLOSURE = flags.ranking
  ? "This queue is ordered by a match score computed with AI. The score is advisory: you can reorder it at any time, see the full pool, and no candidate is ever rejected automatically."
  : "Automated ranking is switched off for this deployment. Candidates appear in a neutral order and match scores are shown as context only.";
