import Dexie, { type EntityTable } from "dexie";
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

/**
 * KrishFlashcardsDB — the single local IndexedDB database backing the entire app.
 * Nothing here ever touches a network. All persistence is on-device.
 */
class KrishFlashcardsDB extends Dexie {
  documents!: EntityTable<DocumentRecord, "id">;
  documentChunks!: EntityTable<DocumentChunk, "id">;
  flashcards!: EntityTable<Flashcard, "id">;
  flashcardSets!: EntityTable<FlashcardSet, "id">;
  quizzes!: EntityTable<QuizRecord, "id">;
  quizAttempts!: EntityTable<QuizAttempt, "id">;
  summaries!: EntityTable<SummaryRecord, "id">;
  chats!: EntityTable<ChatRecord, "id">;
  chatMessages!: EntityTable<ChatMessage, "id">;
  collections!: EntityTable<Collection, "id">;
  history!: EntityTable<HistoryEntry, "id">;
  settings!: EntityTable<AppSettings, "id">;

  constructor() {
    super("krish-flashcards-db");

    this.version(1).stores({
      documents: "id, name, sourceType, collectionId, createdAt, lastOpenedAt",
      documentChunks: "id, documentId, rangeStart",
      flashcards: "id, documentId, collectionId, difficulty, createdAt",
      flashcardSets: "id, documentId, collectionId, createdAt",
      quizzes: "id, documentId, collectionId, type, createdAt",
      quizAttempts: "id, quizId, completedAt",
      summaries: "id, documentId, length, createdAt",
      chats: "id, documentId, updatedAt",
      chatMessages: "id, chatId, createdAt",
      collections: "id, name, createdAt, updatedAt",
      history: "id, type, refId, documentId, createdAt",
      settings: "id",
    });
  }
}

export const db = new KrishFlashcardsDB();

/** Call once at app startup to guarantee the singleton settings row exists. */
export async function ensureSettingsRow(): Promise<AppSettings> {
  const existing = await db.settings.get("singleton");
  if (existing) return existing;

  const fresh: AppSettings = {
    id: "singleton",
    openRouterApiKeyEncrypted: null,
    selectedModelId: "nvidia/nemotron-3-super:free",
    theme: "dark",
    language: "English",
    hasCompletedOnboarding: false,
    storageUsedBytes: 0,
    updatedAt: Date.now(),
  };
  await db.settings.add(fresh);
  return fresh;
}

/** Computes approximate local storage usage across all tables, in bytes. */
export async function computeStorageUsage(): Promise<number> {
  const tables = db.tables;
  let totalBytes = 0;
  for (const table of tables) {
    const rows = await table.toArray();
    const json = JSON.stringify(rows);
    totalBytes += new TextEncoder().encode(json).length;
  }
  return totalBytes;
}

/** Wipes every table. Used by Settings > Clear All Data. Irreversible. */
export async function clearAllLocalData(): Promise<void> {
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
        db.settings.clear(),
      ]);
    }
  );
  await ensureSettingsRow();
}
