import { nanoid } from "nanoid";
import { db } from "../db/schema";
import type { HistoryEntry } from "@/shared/types";

const MAX_HISTORY_ENTRIES = 10;

export const historyRepository = {
  async record(input: {
    type: HistoryEntry["type"];
    refId: string;
    title: string;
    documentId: string | null;
  }): Promise<HistoryEntry> {
    const entry: HistoryEntry = {
      id: nanoid(),
      type: input.type,
      refId: input.refId,
      title: input.title,
      documentId: input.documentId,
      createdAt: Date.now(),
    };
    await db.history.add(entry);

    const all = await db.history.orderBy("createdAt").reverse().toArray();
    if (all.length > MAX_HISTORY_ENTRIES) {
      const toRemove = all.slice(MAX_HISTORY_ENTRIES);
      await db.history.bulkDelete(toRemove.map((e) => e.id));
    }

    return entry;
  },

  async listRecent(limit: number = MAX_HISTORY_ENTRIES): Promise<HistoryEntry[]> {
    return db.history.orderBy("createdAt").reverse().limit(limit).toArray();
  },

  async remove(id: string): Promise<void> {
    await db.history.delete(id);
  },

  async clear(): Promise<void> {
    await db.history.clear();
  },
};
