import { create } from "zustand";
import type { DocumentRecord } from "@/shared/types";
import {
  importFile,
  importPastedText,
  type ImportProgress,
} from "./documentImportService";

interface ImportState {
  isImporting: boolean;
  progress: ImportProgress | null;
  error: string | null;
  lastImported: DocumentRecord | null;
  importFromFile: (file: File) => Promise<DocumentRecord | null>;
  importFromPastedText: (text: string, title?: string) => Promise<DocumentRecord | null>;
  reset: () => void;
}

export const useDocumentImportStore = create<ImportState>((set) => ({
  isImporting: false,
  progress: null,
  error: null,
  lastImported: null,

  importFromFile: async (file: File) => {
    set({ isImporting: true, error: null, progress: { stage: "reading" } });
    try {
      const document = await importFile(file, (progress) => set({ progress }));
      set({ isImporting: false, lastImported: document, progress: null });
      return document;
    } catch (err) {
      set({
        isImporting: false,
        progress: null,
        error: err instanceof Error ? err.message : "Import failed.",
      });
      return null;
    }
  },

  importFromPastedText: async (text: string, title?: string) => {
    set({ isImporting: true, error: null, progress: { stage: "saving" } });
    try {
      const document = await importPastedText(text, title);
      set({ isImporting: false, lastImported: document, progress: null });
      return document;
    } catch (err) {
      set({
        isImporting: false,
        progress: null,
        error: err instanceof Error ? err.message : "Import failed.",
      });
      return null;
    }
  },

  reset: () => set({ isImporting: false, progress: null, error: null, lastImported: null }),
}));
