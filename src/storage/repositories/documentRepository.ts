import { nanoid } from "nanoid";
import { db } from "../db/schema";
import type {
  DocumentRecord,
  DocumentChunk,
  DocumentSourceType,
} from "@/shared/types";

export interface CreateDocumentInput {
  name: string;
  sourceType: DocumentSourceType;
  sizeBytes: number;
  pageCount: number | null;
  fullText: string;
  collectionId?: string | null;
}

export const documentRepository = {
  async create(input: CreateDocumentInput): Promise<DocumentRecord> {
    const now = Date.now();
    const record: DocumentRecord = {
      id: nanoid(),
      name: input.name,
      sourceType: input.sourceType,
      sizeBytes: input.sizeBytes,
      pageCount: input.pageCount,
      fullText: input.fullText,
      isChunked: false,
      chunkSize: null,
      createdAt: now,
      updatedAt: now,
      lastOpenedAt: now,
      collectionId: input.collectionId ?? null,
    };
    await db.documents.add(record);
    return record;
  },

  async addChunks(
    documentId: string,
    chunks: Omit<DocumentChunk, "id" | "documentId">[]
  ): Promise<DocumentChunk[]> {
    const fullChunks: DocumentChunk[] = chunks.map((c) => ({
      ...c,
      id: nanoid(),
      documentId,
    }));
    await db.documentChunks.bulkAdd(fullChunks);
    await db.documents.update(documentId, {
      isChunked: true,
      chunkSize: 100,
      updatedAt: Date.now(),
    });
    return fullChunks;
  },

  async getById(id: string): Promise<DocumentRecord | undefined> {
    return db.documents.get(id);
  },

  async getChunksForDocument(documentId: string): Promise<DocumentChunk[]> {
    return db.documentChunks.where("documentId").equals(documentId).sortBy("rangeStart");
  },

  async listAll(): Promise<DocumentRecord[]> {
    return db.documents.orderBy("createdAt").reverse().toArray();
  },

  async listRecent(limit: number): Promise<DocumentRecord[]> {
    return db.documents.orderBy("lastOpenedAt").reverse().limit(limit).toArray();
  },

  async listByCollection(collectionId: string): Promise<DocumentRecord[]> {
    return db.documents.where("collectionId").equals(collectionId).toArray();
  },

  async touchOpened(id: string): Promise<void> {
    await db.documents.update(id, { lastOpenedAt: Date.now() });
  },

  async rename(id: string, name: string): Promise<void> {
    await db.documents.update(id, { name, updatedAt: Date.now() });
  },

  async moveToCollection(id: string, collectionId: string | null): Promise<void> {
    await db.documents.update(id, { collectionId, updatedAt: Date.now() });
  },

  async remove(id: string): Promise<void> {
    await db.transaction("rw", db.documents, db.documentChunks, async () => {
      await db.documentChunks.where("documentId").equals(id).delete();
      await db.documents.delete(id);
    });
  },

  async search(query: string): Promise<DocumentRecord[]> {
    const lower = query.toLowerCase();
    const all = await db.documents.toArray();
    return all.filter((d) => d.name.toLowerCase().includes(lower));
  },
};
