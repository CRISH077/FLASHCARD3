import type { Difficulty } from "@/shared/types";

export interface RawFlashcardOutput {
  question: string;
  answer: string;
  difficulty: Difficulty;
}

/**
 * Builds the prompt for flashcard generation. We ask for strict JSON so
 * parsing is deterministic — free models vary in instruction-following,
 * so the prompt is intentionally explicit and repetitive about format.
 */
export function buildFlashcardPrompt(input: {
  sourceText: string;
  count: number;
}): { system: string; user: string } {
  const system = `You are a study assistant that converts source material into flashcards.
You MUST respond with ONLY a valid JSON array, no prose, no markdown code fences, no explanation.
Each array item must be an object with exactly these keys: "question" (string), "answer" (string), "difficulty" (one of "easy", "medium", "hard").
Questions should be specific and answerable from the source text alone. Answers should be concise (1-3 sentences) but complete.
Vary difficulty based on how much synthesis vs. recall the question requires.`;

  const user = `Generate exactly ${input.count} flashcards from the following source material.

SOURCE MATERIAL:
"""
${truncateForPrompt(input.sourceText)}
"""

Respond with ONLY the JSON array.`;

  return { system, user };
}

export function parseFlashcardResponse(raw: string): RawFlashcardOutput[] {
  const cleaned = stripCodeFences(raw);
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error(
      "The AI's response wasn't valid JSON. Try regenerating, or try a different model."
    );
  }

  if (!Array.isArray(parsed)) {
    throw new Error("Expected a JSON array of flashcards but got something else.");
  }

  return parsed
    .filter(
      (item): item is RawFlashcardOutput =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as Record<string, unknown>).question === "string" &&
        typeof (item as Record<string, unknown>).answer === "string"
    )
    .map((item) => ({
      question: item.question.trim(),
      answer: item.answer.trim(),
      difficulty: normalizeDifficulty(item.difficulty),
    }));
}

function normalizeDifficulty(value: unknown): Difficulty {
  if (value === "easy" || value === "medium" || value === "hard") return value;
  return "medium";
}

export function stripCodeFences(text: string): string {
  return text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
}

/**
 * Free OpenRouter models have real context limits, and very long documents
 * (e.g. a 482-page PDF) need chunk-level processing rather than one giant
 * prompt. This caps a single prompt's source text to a safe character count;
 * callers processing large documents should pass one chunk at a time
 * (see documentChunking in Stage 3) rather than the full fullText.
 */
function truncateForPrompt(text: string, maxChars = 24_000): string {
  if (text.length <= maxChars) return text;
  return text.slice(0, maxChars) + "\n\n[...source truncated for length...]";
}
