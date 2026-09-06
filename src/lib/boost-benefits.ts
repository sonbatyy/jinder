import { DESIRED_ROLE_LIMIT } from "./plans";

/** How far back "who looked at you" reaches. Pure, so both sides can read it. */
export const VIEW_WINDOW_DAYS = 30;

/**
 * What Boost actually changes, written once.
 *
 * Every line here is a real difference in behaviour somewhere in the code, not
 * marketing. If a line cannot be pointed at a branch that reads the boost
 * flag, it does not belong on this list.
 */
export const BOOST_BENEFITS: { title: string; free: string; boosted: string }[] = [
  {
    title: "Who looked at you",
    free: `The number of companies that read your profile in the last ${VIEW_WINDOW_DAYS} days`,
    boosted: "Their names, the role they were filling, and when they read you",
  },
  {
    title: "Jobs you can look for",
    free: `${DESIRED_ROLE_LIMIT.free} title at a time`,
    boosted: `${DESIRED_ROLE_LIMIT.boosted} at once, so you reach every queue you fit`,
  },
  {
    title: "Where your like lands",
    free: "In the queue, ordered by how well you fit",
    boosted: "At the top of the queue, above everyone who has not boosted",
  },
];
