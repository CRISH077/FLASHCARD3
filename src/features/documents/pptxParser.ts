import JSZip from "jszip";

export class PptxParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PptxParseError";
  }
}

export interface PptxSlideText {
  slideNumber: number;
  text: string;
}

export interface PptxParseResult {
  slideCount: number;
  slides: PptxSlideText[];
  fullText: string;
}

/**
 * A .pptx file is a ZIP archive of OOXML parts. Slide text lives in
 * ppt/slides/slideN.xml, with each text run wrapped in <a:t>...</a:t>
 * (DrawingML text-run tags). We don't need a full XML parser for this —
 * extracting <a:t> contents with a targeted regex is reliable because
 * that tag is specifically for literal run text, not attributes or markup.
 */
function extractTextRuns(slideXml: string): string {
  const matches = slideXml.matchAll(/<a:t>([^<]*)<\/a:t>/g);
  const texts: string[] = [];
  for (const match of matches) {
    const decoded = decodeXmlEntities(match[1]);
    if (decoded.trim()) texts.push(decoded);
  }
  return texts.join(" ");
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function naturalSlideSort(a: string, b: string): number {
  const numA = parseInt(a.match(/slide(\d+)\.xml/)?.[1] ?? "0", 10);
  const numB = parseInt(b.match(/slide(\d+)\.xml/)?.[1] ?? "0", 10);
  return numA - numB;
}

export async function parsePptx(file: File): Promise<PptxParseResult> {
  let zip: JSZip;
  try {
    const arrayBuffer = await file.arrayBuffer();
    zip = await JSZip.loadAsync(arrayBuffer);
  } catch {
    throw new PptxParseError(
      "Couldn't open this PowerPoint file. It may be corrupted."
    );
  }

  const slideFileNames = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort(naturalSlideSort);

  if (slideFileNames.length === 0) {
    throw new PptxParseError(
      "No slides found in this file. Make sure it's a valid .pptx file (not the older .ppt format)."
    );
  }

  const slides: PptxSlideText[] = [];
  for (let i = 0; i < slideFileNames.length; i++) {
    const fileName = slideFileNames[i];
    const xmlContent = await zip.files[fileName].async("text");
    const text = extractTextRuns(xmlContent);
    slides.push({ slideNumber: i + 1, text });
  }

  return {
    slideCount: slides.length,
    slides,
    fullText: slides
      .map((s) => `[Slide ${s.slideNumber}]\n${s.text}`)
      .join("\n\n"),
  };
}
