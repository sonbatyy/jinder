import type { PipelineStage } from "@prisma/client";

/**
 * Three states a person can be in for one role, and nothing else.
 *
 * The six stage board this replaces asked you to file everybody by hand into
 * columns the product could not verify, so the board drifted out of date the
 * moment anyone forgot. These three are almost entirely derived: saving them
 * puts them in Saved, a mutual yes moves them to Talking on its own, and the
 * only judgement left to make is whether it is finished.
 *
 * The database still stores the old six values, so nothing had to be thrown
 * away and old rows keep working. This is the only place that mapping lives.
 */
export type HiringStep = "SAVED" | "TALKING" | "DONE";

export const HIRING_STEPS: { key: HiringStep; label: string; blurb: string }[] = [
  { key: "SAVED", label: "Saved", blurb: "You said yes. They have not answered yet." },
  { key: "TALKING", label: "Talking", blurb: "You both said yes, so a conversation is open." },
  { key: "DONE", label: "Done", blurb: "Hired, or not this time. Filed away either way." },
];

const TO_STEP: Record<PipelineStage, HiringStep> = {
  NEW: "SAVED",
  REVIEWING: "SAVED",
  CHATTING: "TALKING",
  INTERVIEW: "TALKING",
  OFFER: "TALKING",
  CLOSED: "DONE",
};

const TO_STAGE: Record<HiringStep, PipelineStage> = {
  SAVED: "NEW",
  TALKING: "CHATTING",
  DONE: "CLOSED",
};

/**
 * A match outranks whatever is stored: if the two sides have matched and
 * nobody has closed it, they are talking, whatever the row says.
 */
export function stepOf(stage: PipelineStage, matched: boolean): HiringStep {
  const stored = TO_STEP[stage];
  if (stored === "DONE") return "DONE";
  return matched ? "TALKING" : stored;
}

export function stageFor(step: HiringStep): PipelineStage {
  return TO_STAGE[step];
}
