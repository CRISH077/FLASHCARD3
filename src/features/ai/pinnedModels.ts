import type { PinnedModel } from "@/shared/types";

/**
 * The 6 free OpenRouter models Krish FlashCards offers in its model selector.
 * These slugs were verified against OpenRouter's live catalog (openrouter.ai)
 * as of mid-2026. OpenRouter's free lineup does change over time — if a model
 * is ever retired, `fetchLiveModelInfo` (see openRouterClient.ts) will mark it
 * unavailable rather than the app silently failing.
 */
export const PINNED_MODELS: PinnedModel[] = [
  {
    id: "openrouter/owl-alpha",
    displayName: "Owl Alpha",
    provider: "OpenRouter",
    fallbackContextTokens: 1_050_000,
  },
  {
    id: "nvidia/nemotron-3-ultra-550b-a55b:free",
    displayName: "NVIDIA Nemotron 3 Ultra",
    provider: "NVIDIA",
    fallbackContextTokens: 1_000_000,
  },
  {
    id: "nex-agi/nex-n2-pro:free",
    displayName: "Nex AGI: Nex-N2-Pro",
    provider: "Nex AGI",
    fallbackContextTokens: 262_144,
  },
  {
    id: "poolside/laguna-m.1:free",
    displayName: "Poolside Laguna M.1",
    provider: "Poolside",
    fallbackContextTokens: 262_144,
  },
  {
    id: "nvidia/nemotron-3-super-120b-a12b:free",
    displayName: "NVIDIA Nemotron 3 Super",
    provider: "NVIDIA",
    fallbackContextTokens: 1_000_000,
  },
  {
    id: "openai/gpt-oss-120b:free",
    displayName: "OpenAI: gpt-oss-120b",
    provider: "OpenAI",
    fallbackContextTokens: 131_072,
  },
];

export const DEFAULT_MODEL_ID = "nvidia/nemotron-3-super-120b-a12b:free";

export function getPinnedModelById(id: string): PinnedModel | undefined {
  return PINNED_MODELS.find((m) => m.id === id);
}
