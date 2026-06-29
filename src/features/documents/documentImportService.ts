import { documentRepository } from "@/storage/repositories";
import type { DocumentRecord, DocumentSourceType } from "@/shared/types";
import { parsePdf, getPdfPageCount } from "./pdfParser";
import { parseDocx } from "./docxParser";
import { parsePptx } from "./pptxParser";
import { parseTxt } from "./txtParser";
import { shouldChunkDocument, computePageRangeChunks } from "./chunking";

export class UnsupportedFileTypeError extends Error {
  constructor(extension: string) {
    super(
      `"${extension}" files aren't supported. Upload a PDF, DOCX, PPT, or TXT file.`
    );
    this.name = "UnsupportedFileTypeError";
  }
}

function detectSourceType(file: File): DocumentSourceType {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) return "pdf";
  if (name.endsWith(".docx")) return "docx";
  if (name.endsWith(".pptx") || name.endsWith(".ppt")) return "ppt";
  if (name.endsWith(".txt")) return "txt";
  const extension = name.split(".").pop() ?? name;
  throw new UnsupportedFileTypeError(extension);
}

export interface ImportProgress {
  stage: "reading" | "extracting" | "saving";
  current?: number;
  total?: number;
}

/**
 * Imports a file (PDF, DOCX, PPT, or TXT), extracts its text, saves it as a
 * DocumentRecord, and — for PDFs over 100 pages — automatically creates
 * page-range chunks per the product spec. Returns the saved document.
 */
export async function importFile(
  file: File,
  onProgress?: (progress: ImportProgress) => void
): Promise<DocumentRecord> {
  const sourceType = detectSourceType(file);
  onProgress?.({ stage: "reading" });

  let fullText: string;
  let pageCount: number | null = null;
  let pdfPages: { pageNumber: number; text: string }[] | null = null;

  switch (sourceType) {
    case "pdf": {
      pageCount = await getPdfPageCount(file);
      onProgress?.({ stage: "extracting", current: 0, total: pageCount });
      const result = await parsePdf(file, (current, total) =>
        onProgress?.({ stage: "extracting", current, total })
      );
      fullText = result.fullText;
      pdfPages = result.pages;
      break;
    }
    case "docx": {
      onProgress?.({ stage: "extracting" });
      const result = await parseDocx(file);
      fullText = result.fullText;
      break;
    }
    case "ppt": {
      onProgress?.({ stage: "extracting" });
      const result = await parsePptx(file);
      fullText = result.fullText;
      pageCount = result.slideCount;
      break;
    }
    case "txt": {
      onProgress?.({ stage: "extracting" });
      const result = await parseTxt(file);
      fullText = result.fullText;
      break;
    }
    case "paste":
      // Paste-text never reaches this function — see importPastedText below.
      throw new Error("Use importPastedText for pasted text.");
  }

  onProgress?.({ stage: "saving" });

  const document = await documentRepository.create({
    name: file.name,
    sourceType,
    sizeBytes: file.size,
    pageCount,
    fullText,
  });

  if (sourceType === "pdf" && pageCount && shouldChunkDocument(pageCount) && pdfPages) {
    const chunkRanges = computePageRangeChunks(pageCount);
    const chunksWithText = chunkRanges.map((range) => {
      const pagesInRange = pdfPages!.filter(
        (p) => p.pageNumber >= range.rangeStart && p.pageNumber <= range.rangeEnd
      );
      const text = pagesInRange.map((p) => p.text).join("\n\n");
      return {
        rangeStart: range.rangeStart,
        rangeEnd: range.rangeEnd,
        label: range.label,
        text,
        charCount: text.length,
      };
    });
    await documentRepository.addChunks(document.id, chunksWithText);
  }

  return document;
}

const MAX_PASTE_LENGTH = 200_000; // generous cap to keep IndexedDB writes fast

export class PasteTooLongError extends Error {
  constructor() {
    super("That's a lot of text — try pasting a smaller section.");
    this.name = "PasteTooLongError";
  }
}

/**
 * Saves pasted text as a document, matching the "Paste Text" input mode
 * shown in the upload screen mockup.
 */
export async function importPastedText(
  text: string,
  title?: string
): Promise<DocumentRecord> {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error("Paste some text first.");
  }
  if (trimmed.length > MAX_PASTE_LENGTH) {
    throw new PasteTooLongError();
  }

  return documentRepository.create({
    name: title?.trim() || `Pasted text — ${new Date().toLocaleDateString()}`,
    sourceType: "paste",
    sizeBytes: new TextEncoder().encode(trimmed).length,
    pageCount: null,
    fullText: trimmed,
  });
}
