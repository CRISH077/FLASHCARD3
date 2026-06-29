export class TxtParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TxtParseError";
  }
}

export async function parseTxt(file: File): Promise<{ fullText: string }> {
  try {
    const text = await file.text();
    return { fullText: text.trim() };
  } catch {
    throw new TxtParseError("Couldn't read this text file.");
  }
}
