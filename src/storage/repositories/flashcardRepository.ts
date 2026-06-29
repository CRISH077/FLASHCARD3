import { nanoid } from "nanoid";
import { db } from "../db/schema";
import type { Flashcard, FlashcardSet, Difficulty } from "@/shared/types";

export interface CreateFlashcardInput {
  documentId: string | null;
  collectionId?: string | null;
  question: string;
  answer: string;
  difficulty?: Difficulty;
}

export const flashcardRepository = {
  async createMany(
    inputs: CreateFlashcardInput[],
    setTitle: string,
    documentId: string | null
  ): Promise<FlashcardSet> {
    const now = Date.now();
    const cards: Flashcard[] = inputs.map((input) => ({
      id: nanoid(),
      documentId: input.documentId,
      collectionId: input.collectionId ?? null,
      question: input.question,
      answer: input.answer,
      difficulty: input.difficulty ?? "medium",
      bookmarked: false,
      timesReviewed: 0,
      timesCorrect: 0,
      lastReviewedAt: null,
      createdAt: now,
    }));

    const set: FlashcardSet = {
      id: nanoid(),
      documentId,
      collectionId: inputs[0]?.collectionId ?? null,
      title: setTitle,
      cardIds: cards.map((c) => c.id),
      createdAt: now,
    };

    await db.transaction("rw", db.flashcards, db.flashcardSets, async () => {
      await db.flashcards.bulkAdd(cards);
      await db.flashcardSets.add(set);
    });

    return set;
  },

  async getSetById(id: string): Promise<FlashcardSet | undefined> {
    return db.flashcardSets.get(id);
  },

  async getCardsForSet(set: FlashcardSet): Promise<Flashcard[]> {
    const cards = await db.flashcards.bulkGet(set.cardIds);
    return cards.filter((c): c is Flashcard => c !== undefined);
  },

  async listSetsForDocument(documentId: string): Promise<FlashcardSet[]> {
    return db.flashcardSets.where("documentId").equals(documentId).reverse().sortBy("createdAt");
  },

  async listAllSets(): Promise<FlashcardSet[]> {
    return db.flashcardSets.orderBy("createdAt").reverse().toArray();
  },

  async listBookmarked(): Promise<Flashcard[]> {
    // IndexedDB doesn't index booleans well across all browsers, so filter in memory.
    return db.flashcards.filter((c) => c.bookmarked).toArray();
  },

  async toggleBookmark(id: string): Promise<void> {
    const card = await db.flashcards.get(id);
    if (!card) return;
    await db.flashcards.update(id, { bookmarked: !card.bookmarked });
  },

  async setDifficulty(id: string, difficulty: Difficulty): Promise<void> {
    await db.flashcards.update(id, { difficulty });
  },

  async recordReview(id: string, wasCorrect: boolean): Promise<void> {
    const card = await db.flashcards.get(id);
    if (!card) return;
    await db.flashcards.update(id, {
      timesReviewed: card.timesReviewed + 1,
      timesCorrect: card.timesCorrect + (wasCorrect ? 1 : 0),
      lastReviewedAt: Date.now(),
    });
  },

  async deleteSet(setId: string): Promise<void> {
    const set = await db.flashcardSets.get(setId);
    if (!set) return;
    await db.transaction("rw", db.flashcards, db.flashcardSets, async () => {
      await db.flashcards.bulkDelete(set.cardIds);
      await db.flashcardSets.delete(setId);
    });
  },

  async moveCardsToCollection(cardIds: string[], collectionId: string | null): Promise<void> {
    await db.flashcards.where("id").anyOf(cardIds).modify({ collectionId });
  },
};
