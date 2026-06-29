export type Difficulty = "easy" | "medium" | "hard";

export interface Flashcard {
  id: string;
  documentId: string | null;
  collectionId: string | null;
  question: string;
  answer: string;
  difficulty: Difficulty;
  bookmarked: boolean;
  /** Spaced-repetition-lite stats */
  timesReviewed: number;
  timesCorrect: number;
  lastReviewedAt: number | null;
  createdAt: number;
}

export interface FlashcardSet {
  id: string;
  documentId: string | null;
  collectionId: string | null;
  title: string;
  cardIds: string[];
  createdAt: number;
}

export type QuizQuestionType = "mcq" | "true_false" | "short_answer";

export interface QuizQuestion {
  id: string;
  type: QuizQuestionType;
  prompt: string;
  options: string[] | null; // null for short_answer / true_false uses ["True", "False"]
  correctIndex: number | null; // index into options
  correctAnswerText: string | null; // for short_answer
  explanation: string;
}

export interface QuizRecord {
  id: string;
  documentId: string | null;
  collectionId: string | null;
  title: string;
  type: QuizQuestionType;
  questions: QuizQuestion[];
  createdAt: number;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  answers: Record<string, number | string>; // questionId -> chosen index or text
  score: number;
  totalQuestions: number;
  completedAt: number;
}

export type SummaryLength = "short" | "medium" | "detailed";

export interface SummaryRecord {
  id: string;
  documentId: string;
  length: SummaryLength;
  bulletPoints: string[];
  createdAt: number;
}
