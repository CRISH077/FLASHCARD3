import type { SummaryLength } from "@/shared/types";

const BULLET_COUNT_BY_LENGTH: Record<SummaryLength, string> = {
  short: "3-4 bullet points",
  medium: "5-8 bullet points",
  detailed: "10-15 bullet points, allowing sub-points for nuance",
};

export function buildSummaryPrompt(input: {
  sourceText: string;
  length: SummaryLength;
}): { system: string; user: string } {
  const system = `You are a study assistant that summarizes source material into clear bullet points.
You MUST respond with ONLY a valid JSON array of strings, no prose, no markdown code fences, no explanation.
Each string is one bullet point. Bullet points should be self-contained sentences a student could read without the original text.`;

  const user = `Summarize the following source material in ${BULLET_COUNT_BY_LENGTH[input.length]}.

SOURCE MATERIAL:
"""
${truncateForPrompt(input.sourceText)}
"""

Respond with ONLY the JSON array of strings.`;

  return { system, user };
}

export function parseSummaryResponse(raw: string): string[] {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error(
      "The AI's response wasn't valid JSON. Try regenerating, or try a different model."
    );
  }

  if (!Array.isArray(parsed)) {
    throw new Error("Expected a JSON array of bullet points but got something else.");
  }

  return parsed
    .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    .map((item) => item.trim());
}

function truncateForPrompt(text: string, maxChars = 24_000): string {
  if (text.length <= maxChars) return text;
  return text.slice(0, maxChars) + "\n\n[...source truncated for length...]";
}
