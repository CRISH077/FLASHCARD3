import { settingsRepository } from "@/storage/repositories";
import { chatCompletion } from "./openRouterClient";
import {
  buildFlashcardPrompt,
  parseFlashcardResponse,
  buildSummaryPrompt,
  parseSummaryResponse,
  buildQuizPrompt,
  parseQuizResponse,
} from "./prompts";
import type { SummaryLength, QuizQuestionType } from "@/shared/types";

export class MissingApiKeyError extends Error {
  constructor() {
    super("Add your OpenRouter API key in Settings before generating content.");
    this.name = "MissingApiKeyError";
  }
}

/**
 * Resolves the decrypted API key and the user's selected model together,
 * since almost every generation call needs both. Throws a clear,
 * UI-friendly error if no key is set yet, so screens can catch this
 * specific error type and redirect to Settings.
 */
async function resolveCredentials(): Promise<{ apiKey: string; modelId: string }> {
  const [apiKey, settings] = await Promise.all([
    settingsRepository.getDecryptedApiKey(),
    settingsRepository.get(),
  ]);
  if (!apiKey) throw new MissingApiKeyError();
  return { apiKey, modelId: settings.selectedModelId };
}

export interface GeneratedFlashcard {
  question: string;
  answer: string;
  difficulty: "easy" | "medium" | "hard";
}

export async function generateFlashcards(input: {
  sourceText: string;
  count: number;
  modelIdOverride?: string;
}): Promise<GeneratedFlashcard[]> {
  const { apiKey, modelId } = await resolveCredentials();
  const { system, user } = buildFlashcardPrompt({
    sourceText: input.sourceText,
    count: input.count,
  });

  const raw = await chatCompletion({
    apiKey,
    modelId: input.modelIdOverride ?? modelId,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    temperature: 0.6,
  });

  return parseFlashcardResponse(raw);
}

export async function generateSummary(input: {
  sourceText: string;
  length: SummaryLength;
  modelIdOverride?: string;
}): Promise<string[]> {
  const { apiKey, modelId } = await resolveCredentials();
  const { system, user } = buildSummaryPrompt({
    sourceText: input.sourceText,
    length: input.length,
  });

  const raw = await chatCompletion({
    apiKey,
    modelId: input.modelIdOverride ?? modelId,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    temperature: 0.4,
  });

  return parseSummaryResponse(raw);
}

export async function generateQuiz(input: {
  sourceText: string;
  type: QuizQuestionType;
  count: number;
  modelIdOverride?: string;
}) {
  const { apiKey, modelId } = await resolveCredentials();
  const { system, user } = buildQuizPrompt({
    sourceText: input.sourceText,
    type: input.type,
    count: input.count,
  });

  const raw = await chatCompletion({
    apiKey,
    modelId: input.modelIdOverride ?? modelId,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    temperature: 0.5,
  });

  return parseQuizResponse(raw, input.type);
}
