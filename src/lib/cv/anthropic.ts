import { EMPTY_CV, type CvParser, type ParsedCv } from "./types";
import { HeuristicCvParser } from "./heuristic";
import { SKILL_VOCABULARY } from "./vocabulary";

const MODEL = "claude-sonnet-5";

/**
 * CV parser backed by an LLM. Optional, enabled with CV_PARSER=anthropic and an
 * ANTHROPIC_API_KEY. Falls back to the heuristic parser on any failure so a
 * bad key or a rate limit never blocks onboarding.
 */
export class AnthropicCvParser implements CvParser {
  readonly name = "anthropic";

  constructor(private readonly apiKey: string) {}

  async parse(text: string): Promise<ParsedCv> {
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": this.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: 4096,
          tools: [
            {
              name: "emit_profile",
              description: "Return the structured profile extracted from the CV.",
              input_schema: {
                type: "object",
                properties: {
                  fullName: { type: ["string", "null"] },
                  headline: { type: ["string", "null"] },
                  email: { type: ["string", "null"] },
                  phone: { type: ["string", "null"] },
                  location: { type: ["string", "null"] },
                  bio: { type: ["string", "null"] },
                  yearsExperience: { type: ["number", "null"] },
                  skills: {
                    type: "array",
                    items: { type: "string", enum: [...SKILL_VOCABULARY] },
                  },
                  languages: { type: "array", items: { type: "string" } },
                  certifications: { type: "array", items: { type: "string" } },
                  links: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: { label: { type: "string" }, url: { type: "string" } },
                      required: ["label", "url"],
                    },
                  },
                  experiences: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        title: { type: "string" },
                        company: { type: "string" },
                        startDate: { type: ["string", "null"] },
                        endDate: { type: ["string", "null"] },
                        current: { type: "boolean" },
                        description: { type: "string" },
                      },
                      required: ["title", "company", "current", "description"],
                    },
                  },
                  educations: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        school: { type: "string" },
                        degree: { type: "string" },
                        field: { type: "string" },
                        startYear: { type: ["number", "null"] },
                        endYear: { type: ["number", "null"] },
                      },
                      required: ["school", "degree"],
                    },
                  },
                },
                required: ["skills", "experiences", "educations"],
              },
            },
          ],
          tool_choice: { type: "tool", name: "emit_profile" },
          messages: [
            {
              role: "user",
              content:
                "Extract a structured professional profile from this CV. Only use skills from the provided enum. Dates as ISO strings. Do not invent anything that is not in the text.\n\n<cv>\n" +
                text.slice(0, 60_000) +
                "\n</cv>",
            },
          ],
        }),
      });

      if (!res.ok) throw new Error(`Anthropic API ${res.status}`);
      const json = await res.json();
      const block = json.content?.find((c: { type: string }) => c.type === "tool_use");
      if (!block) throw new Error("no tool_use block in response");
      return { ...EMPTY_CV, ...block.input } as ParsedCv;
    } catch (err) {
      console.error("[cv] anthropic parser failed, falling back to heuristic:", err);
      return new HeuristicCvParser().parse(text);
    }
  }
}
