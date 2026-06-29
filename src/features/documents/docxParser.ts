import * as mammoth from "mammoth";

export class DocxParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DocxParseError";
  }
}

export interface DocxParseResult {
  fullText: string;
  warnings: string[];
}

/**
 * Extracts plain text from a .docx file. Mammoth's browser build accepts
 * an ArrayBuffer directly — no server round-trip needed, consistent with
 * this app's local-first design.
 */
export async function parseDocx(file: File): Promise<DocxParseResult> {
  const arrayBuffer = await file.arrayBuffer();

  try {
    const result = await mammoth.extractRawText({ arrayBuffer });
    return {
      fullText: result.value.trim(),
      warnings: result.messages.map((m) => m.message),
    };
  } catch (err) {
    throw new DocxParseError(
      err instanceof Error
        ? `Couldn't read this Word document: ${err.message}`
        : "Couldn't read this Word document. It may be corrupted or in an unsupported format."
    );
  }
}
