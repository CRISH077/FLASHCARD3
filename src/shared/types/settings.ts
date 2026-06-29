export type ThemeMode = "dark" | "light" | "system";

/**
 * Pinned curated free models shown in the model selector.
 * Pricing/context/availability fields are refreshed at runtime from
 * OpenRouter's /api/v1/models endpoint — these are just stable identity anchors.
 */
export interface PinnedModel {
  id: string; // OpenRouter slug, e.g. "nvidia/nemotron-3-ultra:free"
  displayName: string;
  provider: string;
  fallbackContextTokens: number;
}

export interface LiveModelInfo extends PinnedModel {
  contextTokens: number;
  isAvailable: boolean;
  description: string | null;
}

export interface AppSettings {
  id: "singleton"; // single-row table
  openRouterApiKeyEncrypted: string | null;
  selectedModelId: string;
  theme: ThemeMode;
  language: string;
  hasCompletedOnboarding: boolean;
  storageUsedBytes: number;
  updatedAt: number;
}

export interface ConnectionTestResult {
  ok: boolean;
  message: string;
  modelUsed?: string;
}
