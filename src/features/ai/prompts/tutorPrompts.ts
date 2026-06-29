import type { ORChatMessage } from "../openRouterClient";

/**
 * Builds the message list for an AI Tutor chat turn. Unlike the other
 * generation features, this is free-form conversational text, not JSON —
 * the model should answer naturally, the way ChatGPT or NotebookLM would
 * when discussing an uploaded document.
 */
export function buildTutorMessages(input: {
  documentText: string | null;
  conversationHistory: ORChatMessage[];
  newUserMessage: string;
}): ORChatMessage[] {
  const systemPrompt = input.documentText
    ? `You are a friendly, knowledgeable study tutor helping a student understand a document they've uploaded.
Answer questions grounded in the document content below. If something isn't covered in the document, say so clearly before offering general knowledge, so the student knows the difference.
Keep answers focused and well-organized. Use short paragraphs or bullet points for clarity. Don't pad responses with unnecessary preamble.

DOCUMENT CONTENT:
"""
${truncateForPrompt(input.documentText)}
"""`
    : `You are a friendly, knowledgeable study tutor. Help the student understand whatever topic they ask about, the way a great teacher would: clear, well-organized, and focused on building real understanding rather than just giving answers.`;

  return [
    { role: "system", content: systemPrompt },
    ...input.conversationHistory,
    { role: "user", content: input.newUserMessage },
  ];
}

function truncateForPrompt(text: string, maxChars = 28_000): string {
  if (text.length <= maxChars) return text;
  return text.slice(0, maxChars) + "\n\n[...document truncated for length...]";
}
