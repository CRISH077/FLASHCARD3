import type { QuizQuestion, QuizQuestionType } from "@/shared/types";

interface RawQuizQuestion {
  prompt: string;
  options: string[] | null;
  correctIndex: number | null;
  correctAnswerText: string | null;
  explanation: string;
}

const TYPE_INSTRUCTIONS: Record<QuizQuestionType, string> = {
  mcq: `Each question is multiple choice with exactly 4 options. Exactly one option is correct.
Each object must have: "prompt" (string), "options" (array of exactly 4 strings), "correctIndex" (integer 0-3 indicating the correct option), "explanation" (string, 1-2 sentences explaining why the answer is correct).`,
  true_false: `Each question is a true/false statement derived from the source material.
Each object must have: "prompt" (string, a statement that is either true or false), "options" (always the array ["True", "False"]), "correctIndex" (0 for True, 1 for False), "explanation" (string, 1-2 sentences explaining why).`,
  short_answer: `Each question requires a short written answer (a few words to one sentence).
Each object must have: "prompt" (string), "correctAnswerText" (string, the expected answer), "explanation" (string, 1-2 sentences of context).`,
};

export function buildQuizPrompt(input: {
  sourceText: string;
  type: QuizQuestionType;
  count: number;
}): { system: string; user: string } {
  const system = `You are a study assistant that writes quiz questions from source material.
You MUST respond with ONLY a valid JSON array, no prose, no markdown code fences, no explanation.
${TYPE_INSTRUCTIONS[input.type]}
Questions must be answerable from the source text alone. Do not invent facts not present in or reasonably inferred from the source.`;

  const user = `Generate exactly ${input.count} ${input.type === "mcq" ? "multiple choice" : input.type === "true_false" ? "true/false" : "short answer"} questions from the following source material.

SOURCE MATERIAL:
"""
${truncateForPrompt(input.sourceText)}
"""

Respond with ONLY the JSON array.`;

  return { system, user };
}

export function parseQuizResponse(
  raw: string,
  type: QuizQuestionType
): Omit<QuizQuestion, "id">[] {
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
    throw new Error("Expected a JSON array of questions but got something else.");
  }

  return parsed
    .filter(
      (item): item is RawQuizQuestion =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as Record<string, unknown>).prompt === "string"
    )
    .map((item) => ({
      type,
      prompt: item.prompt.trim(),
      options: Array.isArray(item.options) ? item.options.map(String) : null,
      correctIndex:
        typeof item.correctIndex === "number" ? item.correctIndex : null,
      correctAnswerText:
        typeof item.correctAnswerText === "string"
          ? item.correctAnswerText.trim()
          : null,
      explanation:
        typeof item.explanation === "string" ? item.explanation.trim() : "",
    }));
}

function truncateForPrompt(text: string, maxChars = 24_000): string {
  if (text.length <= maxChars) return text;
  return text.slice(0, maxChars) + "\n\n[...source truncated for length...]";
}
