export interface PageRangeChunk {
  rangeStart: number;
  rangeEnd: number;
  label: string;
}

const CHUNK_THRESHOLD_PAGES = 100; // Documents over this size get auto-split
const CHUNK_SIZE = 100;

/**
 * Decides whether a document needs splitting per the product spec:
 * anything over 100 pages gets divided into 100-page ranges
 * (1-100, 101-200, 201-300, ...), with the last chunk taking the remainder.
 */
export function shouldChunkDocument(pageCount: number): boolean {
  return pageCount > CHUNK_THRESHOLD_PAGES;
}

export function computePageRangeChunks(pageCount: number): PageRangeChunk[] {
  if (!shouldChunkDocument(pageCount)) {
    return [{ rangeStart: 1, rangeEnd: pageCount, label: `Pages 1-${pageCount}` }];
  }

  const chunks: PageRangeChunk[] = [];
  for (let start = 1; start <= pageCount; start += CHUNK_SIZE) {
    const end = Math.min(start + CHUNK_SIZE - 1, pageCount);
    chunks.push({ rangeStart: start, rangeEnd: end, label: `Pages ${start}-${end}` });
  }
  return chunks;
}

/**
 * Validates a manually-selected page range against the document's actual
 * page count, used when the user picks a custom range rather than one of
 * the auto-computed 100-page chunks.
 */
export function validateManualPageRange(
  pageCount: number,
  start: number,
  end: number
): { valid: boolean; error?: string } {
  if (!Number.isInteger(start) || !Number.isInteger(end)) {
    return { valid: false, error: "Page numbers must be whole numbers." };
  }
  if (start < 1) return { valid: false, error: "Start page must be at least 1." };
  if (end > pageCount) {
    return { valid: false, error: `This document only has ${pageCount} pages.` };
  }
  if (start > end) {
    return { valid: false, error: "Start page must come before end page." };
  }
  return { valid: true };
}
