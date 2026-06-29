import { nanoid } from "nanoid";
import { db } from "../db/schema";
import type { ChatRecord, ChatMessage } from "@/shared/types";

const MAX_STORED_CHATS = 10;

export const chatRepository = {
  async create(input: {
    documentId: string | null;
    title: string;
    modelId: string;
  }): Promise<ChatRecord> {
    const now = Date.now();
    const chat: ChatRecord = {
      id: nanoid(),
      documentId: input.documentId,
      title: input.title,
      modelId: input.modelId,
      createdAt: now,
      updatedAt: now,
    };
    await db.chats.add(chat);
    await this.enforceHistoryLimit();
    return chat;
  },

  async getById(id: string): Promise<ChatRecord | undefined> {
    return db.chats.get(id);
  },

  async listAll(): Promise<ChatRecord[]> {
    return db.chats.orderBy("updatedAt").reverse().toArray();
  },

  async appendMessage(input: {
    chatId: string;
    role: "user" | "assistant";
    content: string;
  }): Promise<ChatMessage> {
    const message: ChatMessage = {
      id: nanoid(),
      chatId: input.chatId,
      role: input.role,
      content: input.content,
      createdAt: Date.now(),
    };
    await db.chatMessages.add(message);
    await db.chats.update(input.chatId, { updatedAt: Date.now() });
    return message;
  },

  async getMessages(chatId: string): Promise<ChatMessage[]> {
    return db.chatMessages.where("chatId").equals(chatId).sortBy("createdAt");
  },

  async rename(id: string, title: string): Promise<void> {
    await db.chats.update(id, { title, updatedAt: Date.now() });
  },

  async remove(id: string): Promise<void> {
    await db.transaction("rw", db.chats, db.chatMessages, async () => {
      await db.chatMessages.where("chatId").equals(id).delete();
      await db.chats.delete(id);
    });
  },

  /** Krish FlashCards keeps only the most recent 10 chats, per spec. */
  async enforceHistoryLimit(): Promise<void> {
    const all = await db.chats.orderBy("updatedAt").reverse().toArray();
    if (all.length <= MAX_STORED_CHATS) return;
    const toRemove = all.slice(MAX_STORED_CHATS);
    await db.transaction("rw", db.chats, db.chatMessages, async () => {
      for (const chat of toRemove) {
        await db.chatMessages.where("chatId").equals(chat.id).delete();
        await db.chats.delete(chat.id);
      }
    });
  },

  async search(query: string): Promise<ChatRecord[]> {
    const lower = query.toLowerCase();
    const all = await db.chats.toArray();
    return all.filter((c) => c.title.toLowerCase().includes(lower));
  },
};
