import { nanoid } from "nanoid";
import { db } from "../db/schema";
import type { Collection } from "@/shared/types";

export const collectionRepository = {
  async create(name: string, color: string | null = null): Promise<Collection> {
    const now = Date.now();
    const collection: Collection = {
      id: nanoid(),
      name,
      color,
      documentIds: [],
      flashcardIds: [],
      createdAt: now,
      updatedAt: now,
    };
    await db.collections.add(collection);
    return collection;
  },

  async listAll(): Promise<Collection[]> {
    return db.collections.orderBy("updatedAt").reverse().toArray();
  },

  async getById(id: string): Promise<Collection | undefined> {
    return db.collections.get(id);
  },

  async rename(id: string, name: string): Promise<void> {
    await db.collections.update(id, { name, updatedAt: Date.now() });
  },

  async setColor(id: string, color: string | null): Promise<void> {
    await db.collections.update(id, { color, updatedAt: Date.now() });
  },

  async addDocument(collectionId: string, documentId: string): Promise<void> {
    const collection = await db.collections.get(collectionId);
    if (!collection) return;
    if (collection.documentIds.includes(documentId)) return;
    await db.collections.update(collectionId, {
      documentIds: [...collection.documentIds, documentId],
      updatedAt: Date.now(),
    });
    await db.documents.update(documentId, { collectionId });
  },

  async removeDocument(collectionId: string, documentId: string): Promise<void> {
    const collection = await db.collections.get(collectionId);
    if (!collection) return;
    await db.collections.update(collectionId, {
      documentIds: collection.documentIds.filter((id) => id !== documentId),
      updatedAt: Date.now(),
    });
    await db.documents.update(documentId, { collectionId: null });
  },

  async addFlashcards(collectionId: string, flashcardIds: string[]): Promise<void> {
    const collection = await db.collections.get(collectionId);
    if (!collection) return;
    const merged = Array.from(new Set([...collection.flashcardIds, ...flashcardIds]));
    await db.collections.update(collectionId, {
      flashcardIds: merged,
      updatedAt: Date.now(),
    });
    await db.flashcards.where("id").anyOf(flashcardIds).modify({ collectionId });
  },

  async remove(id: string): Promise<void> {
    await db.transaction("rw", db.collections, db.documents, db.flashcards, async () => {
      await db.documents.where("collectionId").equals(id).modify({ collectionId: null });
      await db.flashcards.where("collectionId").equals(id).modify({ collectionId: null });
      await db.collections.delete(id);
    });
  },

  async search(query: string): Promise<Collection[]> {
    const lower = query.toLowerCase();
    const all = await db.collections.toArray();
    return all.filter((c) => c.name.toLowerCase().includes(lower));
  },
};
