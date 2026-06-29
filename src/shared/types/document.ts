export type DocumentSourceType = "pdf" | "docx" | "ppt" | "txt" | "paste";

export interface DocumentChunk {
  id: string;
  documentId: string;
  /** 1-indexed start/end page or section range this chunk represents */
  rangeStart: number;
  rangeEnd: number;
  label: string; // e.g. "Pages 1-100"
  text: string;
  charCount: number;
}

export interface DocumentRecord {
  id: string;
  name: string;
  sourceType: DocumentSourceType;
  sizeBytes: number;
  pageCount: number | null;
  /** Full extracted plain text, concatenated across all pages/sections */
  fullText: string;
  /** Populated when the document was split (e.g. PDFs over 100 pages) */
  isChunked: boolean;
  chunkSize: number | null;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt: number | null;
  collectionId: string | null;
}

export interface DocumentImportResult {
  document: DocumentRecord;
  chunks: DocumentChunk[];
}
