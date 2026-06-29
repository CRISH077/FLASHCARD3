import "./pdfWorkerSetup";
import { getDocument } from "pdfjs-dist";
import type { PDFDocumentProxy } from "pdfjs-dist";

export interface PdfPageText {
  pageNumber: number; // 1-indexed
  text: string;
}

export interface PdfParseResult {
  pageCount: number;
  pages: PdfPageText[];
  fullText: string;
}

const MAX_PDF_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB, per product spec

export class PdfTooLargeError extends Error {
  constructor() {
    super("This PDF is over the 20 MB limit. Try a smaller file.");
    this.name = "PdfTooLargeError";
  }
}

export class PdfParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PdfParseError";
  }
}

async function loadPdfDocument(file: File): Promise<PDFDocumentProxy> {
  if (file.size > MAX_PDF_SIZE_BYTES) {
    throw new PdfTooLargeError();
  }

  const arrayBuffer = await file.arrayBuffer();
  try {
    const loadingTask = getDocument({ data: arrayBuffer });
    return await loadingTask.promise;
  } catch (err) {
    throw new PdfParseError(
      err instanceof Error
        ? `Couldn't read this PDF: ${err.message}`
        : "Couldn't read this PDF. It may be corrupted or password-protected."
    );
  }
}

async function extractPageText(
  pdf: PDFDocumentProxy,
  pageNumber: number
): Promise<string> {
  const page = await pdf.getPage(pageNumber);
  const textContent = await page.getTextContent();
  const text = textContent.items
    .map((item) => ("str" in item ? item.str : ""))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  page.cleanup();
  return text;
}

/**
 * Parses every page of a PDF into text. For very large documents this can
 * take a while — callers should show a progress indicator using onProgress.
 */
export async function parsePdf(
  file: File,
  onProgress?: (current: number, total: number) => void
): Promise<PdfParseResult> {
  const pdf = await loadPdfDocument(file);
  const pageCount = pdf.numPages;
  const pages: PdfPageText[] = [];

  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber++) {
    const text = await extractPageText(pdf, pageNumber);
    pages.push({ pageNumber, text });
    onProgress?.(pageNumber, pageCount);
  }

  await pdf.destroy();

  return {
    pageCount,
    pages,
    fullText: pages.map((p) => p.text).join("\n\n"),
  };
}

/**
 * Extracts text for only a specific page range (1-indexed, inclusive).
 * Used when the user manually selects a page range from a large/chunked
 * document rather than processing the whole thing.
 */
export async function parsePdfPageRange(
  file: File,
  startPage: number,
  endPage: number,
  onProgress?: (current: number, total: number) => void
): Promise<PdfParseResult> {
  const pdf = await loadPdfDocument(file);
  const clampedStart = Math.max(1, startPage);
  const clampedEnd = Math.min(pdf.numPages, endPage);

  if (clampedStart > clampedEnd) {
    await pdf.destroy();
    throw new PdfParseError("Invalid page range.");
  }

  const pages: PdfPageText[] = [];
  const total = clampedEnd - clampedStart + 1;

  for (let pageNumber = clampedStart; pageNumber <= clampedEnd; pageNumber++) {
    const text = await extractPageText(pdf, pageNumber);
    pages.push({ pageNumber, text });
    onProgress?.(pageNumber - clampedStart + 1, total);
  }

  await pdf.destroy();

  return {
    pageCount: pdf.numPages,
    pages,
    fullText: pages.map((p) => p.text).join("\n\n"),
  };
}

/**
 * Just reads the page count without extracting any text — fast, used to
 * decide upfront whether a document needs chunking (>100 pages per spec).
 */
export async function getPdfPageCount(file: File): Promise<number> {
  const pdf = await loadPdfDocument(file);
  const count = pdf.numPages;
  await pdf.destroy();
  return count;
}
