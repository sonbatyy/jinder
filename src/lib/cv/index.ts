import "server-only";
import { HeuristicCvParser } from "./heuristic";
import { AnthropicCvParser } from "./anthropic";
import type { CvParser } from "./types";

/**
 * Provider selection lives here so route handlers never care which parser is
 * configured. Set CV_PARSER=anthropic (plus ANTHROPIC_API_KEY) to swap.
 */
export function getCvParser(): CvParser {
  if (process.env.CV_PARSER === "anthropic" && process.env.ANTHROPIC_API_KEY) {
    return new AnthropicCvParser(process.env.ANTHROPIC_API_KEY);
  }
  return new HeuristicCvParser();
}

export * from "./types";
