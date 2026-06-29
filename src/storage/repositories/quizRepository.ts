import { nanoid } from "nanoid";
import { db } from "../db/schema";
import type {
  QuizRecord,
  QuizQuestion,
  QuizAttempt,
  QuizQuestionType,
} from "@/shared/types";

export const quizRepository = {
  async create(input: {
    documentId: string | null;
    collectionId?: string | null;
    title: string;
    type: QuizQuestionType;
    questions: Omit<QuizQuestion, "id">[];
  }): Promise<QuizRecord> {
    const record: QuizRecord = {
      id: nanoid(),
      documentId: input.documentId,
      collectionId: input.collectionId ?? null,
      title: input.title,
      type: input.type,
      questions: input.questions.map((q) => ({ ...q, id: nanoid() })),
      createdAt: Date.now(),
    };
    await db.quizzes.add(record);
    return record;
  },

  async getById(id: string): Promise<QuizRecord | undefined> {
    return db.quizzes.get(id);
  },

  async listForDocument(documentId: string): Promise<QuizRecord[]> {
    return db.quizzes.where("documentId").equals(documentId).reverse().sortBy("createdAt");
  },

  async listByType(type: QuizQuestionType): Promise<QuizRecord[]> {
    return db.quizzes.where("type").equals(type).reverse().sortBy("createdAt");
  },

  async recordAttempt(input: {
    quizId: string;
    answers: Record<string, number | string>;
    score: number;
    totalQuestions: number;
  }): Promise<QuizAttempt> {
    const attempt: QuizAttempt = {
      id: nanoid(),
      quizId: input.quizId,
      answers: input.answers,
      score: input.score,
      totalQuestions: input.totalQuestions,
      completedAt: Date.now(),
    };
    await db.quizAttempts.add(attempt);
    return attempt;
  },

  async getAttemptsForQuiz(quizId: string): Promise<QuizAttempt[]> {
    return db.quizAttempts.where("quizId").equals(quizId).reverse().sortBy("completedAt");
  },

  async remove(id: string): Promise<void> {
    await db.transaction("rw", db.quizzes, db.quizAttempts, async () => {
      await db.quizAttempts.where("quizId").equals(id).delete();
      await db.quizzes.delete(id);
    });
  },
};
