import { nanoid } from "nanoid";
import { db } from "../db/schema";
import type { SummaryRecord, SummaryLength } from "@/shared/types";

export const summaryRepository = {
  async create(input: {
    documentId: string;
    length: SummaryLength;
    bulletPoints: string[];
  }): Promise<SummaryRecord> {
    const record: SummaryRecord = {
      id: nanoid(),
      documentId: input.documentId,
      length: input.length,
      bulletPoints: input.bulletPoints,
      createdAt: Date.now(),
    };
    await db.summaries.add(record);
    return record;
  },

  async listForDocument(documentId: string): Promise<SummaryRecord[]> {
    return db.summaries.where("documentId").equals(documentId).reverse().sortBy("createdAt");
  },

  async getLatestForDocument(
    documentId: string,
    length: SummaryLength
  ): Promise<SummaryRecord | undefined> {
    const all = await db.summaries
      .where("documentId")
      .equals(documentId)
      .reverse()
      .sortBy("createdAt");
    return all.find((s) => s.length === length);
  },

  async remove(id: string): Promise<void> {
    await db.summaries.delete(id);
  },
};
