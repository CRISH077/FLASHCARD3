import { GlobalWorkerOptions } from "pdfjs-dist";

/**
 * PDF.js needs its worker script's URL resolved correctly by Vite's bundler.
 * The `new URL(..., import.meta.url)` pattern is the documented, build-safe
 * way to do this for pdfjs-dist v4+ — it lets Vite emit and hash the worker
 * file correctly for both dev and production builds, unlike string-path
 * approaches which break once Vite adds content hashes to filenames.
 */
GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.mjs",
  import.meta.url
).toString();
