export interface ChatMessage {
  id: string;
  chatId: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
}

export interface ChatRecord {
  id: string;
  documentId: string | null;
  title: string;
  modelId: string;
  createdAt: number;
  updatedAt: number;
}

export interface Collection {
  id: string;
  name: string;
  color: string | null;
  documentIds: string[];
  flashcardIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface HistoryEntry {
  id: string;
  type: "chat" | "flashcards" | "quiz" | "mcq" | "summary";
  refId: string; // id of the underlying record
  title: string;
  documentId: string | null;
  createdAt: number;
}
