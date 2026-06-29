import { db } from "./schema";
import type {
  DocumentRecord,
  DocumentChunk,
  Flashcard,
  FlashcardSet,
  QuizRecord,
  QuizAttempt,
  SummaryRecord,
  ChatRecord,
  ChatMessage,
  Collection,
  HistoryEntry,
  AppSettings,
} from "@/shared/types";

export const BACKUP_FORMAT_VERSION = 1;

export interface KrishBackupFile {
  formatVersion: number;
  appName: "Krish FlashCards";
  exportedAt: number;
  data: {
    documents: DocumentRecord[];
    documentChunks: DocumentChunk[];
    flashcards: Flashcard[];
    flashcardSets: FlashcardSet[];
    quizzes: QuizRecord[];
    quizAttempts: QuizAttempt[];
    summaries: SummaryRecord[];
    chats: ChatRecord[];
    chatMessages: ChatMessage[];
    collections: Collection[];
    history: HistoryEntry[];
    /** API key is intentionally excluded from backups for safety. */
    settings: Omit<AppSettings, "openRouterApiKeyEncrypted">;
  };
}

export async function buildBackupFile(): Promise<KrishBackupFile> {
  const [
    documents,
    documentChunks,
    flashcards,
    flashcardSets,
    quizzes,
    quizAttempts,
    summaries,
    chats,
    chatMessages,
    collections,
    history,
    settingsRow,
  ] = await Promise.all([
    db.documents.toArray(),
    db.documentChunks.toArray(),
    db.flashcards.toArray(),
    db.flashcardSets.toArray(),
    db.quizzes.toArray(),
    db.quizAttempts.toArray(),
    db.summaries.toArray(),
    db.chats.toArray(),
    db.chatMessages.toArray(),
    db.collections.toArray(),
    db.history.toArray(),
    db.settings.get("singleton"),
  ]);

  const { openRouterApiKeyEncrypted: _omit, ...settingsWithoutKey } =
    settingsRow ?? {
      id: "singleton" as const,
      openRouterApiKeyEncrypted: null,
      selectedModelId: "nvidia/nemotron-3-super:free",
      theme: "dark" as const,
      language: "English",
      hasCompletedOnboarding: true,
      storageUsedBytes: 0,
      updatedAt: Date.now(),
    };

  return {
    formatVersion: BACKUP_FORMAT_VERSION,
    appName: "Krish FlashCards",
    exportedAt: Date.now(),
    data: {
      documents,
      documentChunks,
      flashcards,
      flashcardSets,
      quizzes,
      quizAttempts,
      summaries,
      chats,
      chatMessages,
      collections,
      history,
      settings: settingsWithoutKey,
    },
  };
}

export function downloadBackupFile(backup: KrishBackupFile): void {
  const json = JSON.stringify(backup, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const dateStr = new Date(backup.exportedAt).toISOString().slice(0, 10);
  const a = document.createElement("a");
  a.href = url;
  a.download = `krish-flashcards-backup-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export class BackupValidationError extends Error {}

function validateBackupShape(raw: unknown): raw is KrishBackupFile {
  if (typeof raw !== "object" || raw === null) return false;
  const candidate = raw as Record<string, unknown>;
  if (candidate.appName !== "Krish FlashCards") return false;
  if (typeof candidate.formatVersion !== "number") return false;
  if (typeof candidate.data !== "object" || candidate.data === null) return false;
  const data = candidate.data as Record<string, unknown>;
  const requiredArrayKeys = [
    "documents",
    "documentChunks",
    "flashcards",
    "flashcardSets",
    "quizzes",
    "quizAttempts",
    "summaries",
    "chats",
    "chatMessages",
    "collections",
    "history",
  ];
  return requiredArrayKeys.every((key) => Array.isArray(data[key]));
}

/**
 * Restores a backup file, replacing all current local data.
 * The user's existing API key (if any) is preserved since backups never contain it.
 */
export async function restoreBackupFile(file: File): Promise<void> {
  const text = await file.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new BackupValidationError(
      "This file isn't valid JSON and can't be restored."
    );
  }

  if (!validateBackupShape(parsed)) {
    throw new BackupValidationError(
      "This doesn't look like a Krish FlashCards backup file."
    );
  }

  const backup = parsed;
  const existingSettings = await db.settings.get("singleton");

  await db.transaction(
    "rw",
    [
      db.documents,
      db.documentChunks,
      db.flashcards,
      db.flashcardSets,
      db.quizzes,
      db.quizAttempts,
      db.summaries,
      db.chats,
      db.chatMessages,
      db.collections,
      db.history,
      db.settings,
    ],
    async () => {
      await Promise.all([
        db.documents.clear(),
        db.documentChunks.clear(),
        db.flashcards.clear(),
        db.flashcardSets.clear(),
        db.quizzes.clear(),
        db.quizAttempts.clear(),
        db.summaries.clear(),
        db.chats.clear(),
        db.chatMessages.clear(),
        db.collections.clear(),
        db.history.clear(),
      ]);

      await Promise.all([
        db.documents.bulkAdd(backup.data.documents),
        db.documentChunks.bulkAdd(backup.data.documentChunks),
        db.flashcards.bulkAdd(backup.data.flashcards),
        db.flashcardSets.bulkAdd(backup.data.flashcardSets),
        db.quizzes.bulkAdd(backup.data.quizzes),
        db.quizAttempts.bulkAdd(backup.data.quizAttempts),
        db.summaries.bulkAdd(backup.data.summaries),
        db.chats.bulkAdd(backup.data.chats),
        db.chatMessages.bulkAdd(backup.data.chatMessages),
        db.collections.bulkAdd(backup.data.collections),
        db.history.bulkAdd(backup.data.history),
      ]);

      await db.settings.put({
        ...backup.data.settings,
        id: "singleton",
        openRouterApiKeyEncrypted:
          existingSettings?.openRouterApiKeyEncrypted ?? null,
      });
    }
  );
}
