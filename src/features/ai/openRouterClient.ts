import type { LiveModelInfo } from "@/shared/types";
import { PINNED_MODELS, getPinnedModelById } from "./pinnedModels";

const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

export class OpenRouterError extends Error {
  constructor(
    message: string,
    public readonly statusCode?: number
  ) {
    super(message);
    this.name = "OpenRouterError";
  }
}

export interface ORChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface ORChatCompletionResponse {
  choices: Array<{
    message: { role: string; content: string };
    finish_reason: string;
  }>;
  model: string;
}

interface ORModelsListResponse {
  data: Array<{
    id: string;
    context_length: number;
    description?: string;
  }>;
}

function buildHeaders(apiKey: string): HeadersInit {
  return {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
    // Required-ish by OpenRouter for attribution on free-tier rate limit pools.
    "HTTP-Referer": typeof window !== "undefined" ? window.location.origin : "https://krish-flashcards.app",
    "X-Title": "Krish FlashCards",
  };
}

/**
 * Sends a non-streaming chat completion request. Used for structured
 * generation tasks (flashcards, quiz, MCQ, summary) where we need the
 * full response before we can parse it.
 */
export async function chatCompletion(input: {
  apiKey: string;
  modelId: string;
  messages: ORChatMessage[];
  temperature?: number;
  maxTokens?: number;
}): Promise<string> {
  const response = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: buildHeaders(input.apiKey),
    body: JSON.stringify({
      model: input.modelId,
      messages: input.messages,
      temperature: input.temperature ?? 0.7,
      max_tokens: input.maxTokens ?? 4096,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    throw new OpenRouterError(
      describeHttpError(response.status, errorBody),
      response.status
    );
  }

  const data: ORChatCompletionResponse = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new OpenRouterError("The model returned an empty response.");
  }
  return content;
}

/**
 * Streams a chat completion, calling onToken for each text chunk as it
 * arrives. Used for the AI Tutor / chat experience where token-by-token
 * display matters for perceived speed.
 */
export async function streamChatCompletion(input: {
  apiKey: string;
  modelId: string;
  messages: ORChatMessage[];
  temperature?: number;
  maxTokens?: number;
  onToken: (textChunk: string) => void;
  signal?: AbortSignal;
}): Promise<string> {
  const response = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: buildHeaders(input.apiKey),
    signal: input.signal,
    body: JSON.stringify({
      model: input.modelId,
      messages: input.messages,
      temperature: input.temperature ?? 0.7,
      max_tokens: input.maxTokens ?? 4096,
      stream: true,
    }),
  });

  if (!response.ok || !response.body) {
    const errorBody = await response.text().catch(() => "");
    throw new OpenRouterError(
      describeHttpError(response.status, errorBody),
      response.status
    );
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullText = "";
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (payload === "[DONE]") continue;

      try {
        const parsed = JSON.parse(payload);
        const delta: string | undefined = parsed.choices?.[0]?.delta?.content;
        if (delta) {
          fullText += delta;
          input.onToken(delta);
        }
      } catch {
        // Some keep-alive lines aren't valid JSON (e.g. comments) — skip them.
        continue;
      }
    }
  }

  return fullText;
}

function describeHttpError(status: number, body: string): string {
  if (status === 401) {
    return "Your OpenRouter API key was rejected. Double-check it in Settings.";
  }
  if (status === 402) {
    return "OpenRouter says this account needs credits for this model. Try a free model instead.";
  }
  if (status === 429) {
    return "Rate limit hit for this model (free models are capped at ~20 requests/minute, 200/day). Wait a bit or switch models.";
  }
  if (status >= 500) {
    return "OpenRouter's servers had an error. This usually isn't your fault — try again in a moment.";
  }
  return `OpenRouter request failed (${status}). ${body.slice(0, 200)}`;
}

/**
 * Tests connectivity + key validity by sending a minimal, cheap request
 * to the currently selected model. Used by Settings > Test Connection.
 */
export async function testConnection(
  apiKey: string,
  modelId: string
): Promise<{ ok: boolean; message: string }> {
  if (!apiKey.trim()) {
    return { ok: false, message: "Enter an API key first." };
  }
  try {
    await chatCompletion({
      apiKey,
      modelId,
      messages: [{ role: "user", content: "Reply with just: OK" }],
      maxTokens: 10,
    });
    return { ok: true, message: "Connected successfully." };
  } catch (err) {
    if (err instanceof OpenRouterError) {
      return { ok: false, message: err.message };
    }
    return {
      ok: false,
      message:
        "Couldn't reach OpenRouter. Check your internet connection and try again.",
    };
  }
}

/**
 * Fetches live context-length and availability for the 6 pinned models from
 * OpenRouter's public /models endpoint. Falls back to each model's static
 * fallbackContextTokens if the live fetch fails (e.g. offline) so the
 * selector still renders something reasonable.
 */
export async function fetchLiveModelInfo(): Promise<LiveModelInfo[]> {
  try {
    const response = await fetch(`${OPENROUTER_BASE_URL}/models`);
    if (!response.ok) throw new Error("models list request failed");
    const data: ORModelsListResponse = await response.json();
    const byId = new Map(data.data.map((m) => [m.id, m]));

    return PINNED_MODELS.map((pinned) => {
      const live = byId.get(pinned.id);
      return {
        ...pinned,
        contextTokens: live?.context_length ?? pinned.fallbackContextTokens,
        isAvailable: Boolean(live),
        description: live?.description ?? null,
      };
    });
  } catch {
    return PINNED_MODELS.map((pinned) => ({
      ...pinned,
      contextTokens: pinned.fallbackContextTokens,
      isAvailable: true, // optimistic: assume available, let the actual request surface errors
      description: null,
    }));
  }
}

export function resolveModelDisplayName(modelId: string): string {
  return getPinnedModelById(modelId)?.displayName ?? modelId;
}
