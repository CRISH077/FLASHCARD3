# Krish FlashCards

AI-powered, 100% local-first flashcard and study app. No backend, no database server — everything lives in your browser's IndexedDB. You bring your own OpenRouter API key.

## Build status

This project is being built in stages.

- **Stage 1 — complete**: project scaffold, full Dexie (IndexedDB) storage layer with repositories for documents, flashcards, collections, quizzes, summaries, chats, and settings, plus encrypted local API key storage and full backup/restore logic.
- **Stage 2 — complete**: OpenRouter integration. The 6 pinned free models (with live context-length/availability refresh from OpenRouter's `/models` endpoint), encrypted API key flow, connection testing, streaming + non-streaming chat completions, and prompt templates + JSON-parsing for flashcards, summaries, quizzes/MCQ/true-false, and the AI Tutor chat.
- **Stage 3 — complete**: File ingestion. PDF parsing via PDF.js (with the Vite-safe worker setup), DOCX parsing via mammoth, PPTX text extraction via JSZip (PPTX is just a ZIP of XML — no PPT-specific library needed), plain text/paste handling, and automatic chunking of PDFs over 100 pages into labeled page ranges (1-100, 101-200, ...) with real extracted text per chunk, not placeholders.

The UI currently shows placeholder screens at each route so you can verify the app boots and routes correctly. Real screens (Home, Chat, Library, Flashcard study mode, etc.) are built in later stages — the AI logic in `src/features/ai` is fully functional underneath once a screen calls it, but nothing calls it yet since there's no UI to trigger it from.

## Running it locally

You'll need [Node.js](https://nodejs.org) 20+ installed.

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`).

To typecheck without running the dev server:

```bash
npx tsc -b --noEmit
```

## Where your data lives

- **Documents, flashcards, quizzes, chats, settings** → IndexedDB, via Dexie (`src/storage/db/schema.ts`)
- **Your OpenRouter API key** → IndexedDB, AES-GCM encrypted at rest (`src/shared/lib/cryptoStorage.ts`). See the comment in that file for an honest note on what this encryption does and doesn't protect against on a fully local app with no user password.
- **Backups** → exported as a single JSON file you can save anywhere and re-import later. The API key is never included in backup files.

Nothing in this app calls any server except OpenRouter's API (`https://openrouter.ai/api/v1/...`), and only when you ask it to generate something or test your connection.

## Folder structure

```
src/
  app/            # Root App component, routing, boot logic, global UI store
  features/
    ai/           # OpenRouter client, pinned models, prompt templates, generation service
    documents/    # PDF/DOCX/PPTX/TXT parsing, chunking, unified import service
    ...           # chat, flashcards, collections, quiz, summary, settings, history
  shared/         # Cross-feature components, hooks, types, utilities
  storage/
    db/           # Dexie schema, backup/restore
    repositories/ # Clean data-access layer — feature code never touches Dexie directly
  styles/         # Global CSS, design tokens
```
