import { db, ensureSettingsRow, computeStorageUsage } from "../db/schema";
import type { AppSettings, ThemeMode } from "@/shared/types";
import { encryptApiKey, decryptApiKey } from "@/shared/lib/cryptoStorage";

export const settingsRepository = {
  async get(): Promise<AppSettings> {
    return ensureSettingsRow();
  },

  async setApiKey(plainKey: string): Promise<void> {
    const encrypted = await encryptApiKey(plainKey);
    await db.settings.update("singleton", {
      openRouterApiKeyEncrypted: encrypted,
      updatedAt: Date.now(),
    });
  },

  async getDecryptedApiKey(): Promise<string | null> {
    const settings = await ensureSettingsRow();
    if (!settings.openRouterApiKeyEncrypted) return null;
    try {
      return await decryptApiKey(settings.openRouterApiKeyEncrypted);
    } catch {
      // Wrapping key was lost (e.g. localStorage cleared independently of IndexedDB).
      return null;
    }
  },

  async removeApiKey(): Promise<void> {
    await db.settings.update("singleton", {
      openRouterApiKeyEncrypted: null,
      updatedAt: Date.now(),
    });
  },

  async setSelectedModel(modelId: string): Promise<void> {
    await db.settings.update("singleton", {
      selectedModelId: modelId,
      updatedAt: Date.now(),
    });
  },

  async setTheme(theme: ThemeMode): Promise<void> {
    await db.settings.update("singleton", { theme, updatedAt: Date.now() });
  },

  async setLanguage(language: string): Promise<void> {
    await db.settings.update("singleton", { language, updatedAt: Date.now() });
  },

  async setOnboardingComplete(): Promise<void> {
    await db.settings.update("singleton", {
      hasCompletedOnboarding: true,
      updatedAt: Date.now(),
    });
  },

  async refreshStorageUsage(): Promise<number> {
    const bytes = await computeStorageUsage();
    await db.settings.update("singleton", {
      storageUsedBytes: bytes,
      updatedAt: Date.now(),
    });
    return bytes;
  },
};
