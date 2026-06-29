import { settingsRepository, chatRepository } from "@/storage/repositories";
import { streamChatCompletion } from "./openRouterClient";
import { buildTutorMessages } from "./prompts/tutorPrompts";
import { MissingApiKeyError } from "./generationService";
import type { ORChatMessage } from "./openRouterClient";

/**
 * Sends a user message in an existing chat, streams the assistant's reply
 * token-by-token via onToken, and persists both messages once complete.
 * Returns the full assistant reply text.
 */
export async function sendTutorMessage(input: {
  chatId: string;
  documentText: string | null;
  userMessage: string;
  onToken: (chunk: string) => void;
  signal?: AbortSignal;
}): Promise<string> {
  const [apiKey, settings, priorMessages] = await Promise.all([
    settingsRepository.getDecryptedApiKey(),
    settingsRepository.get(),
    chatRepository.getMessages(input.chatId),
  ]);

  if (!apiKey) throw new MissingApiKeyError();

  await chatRepository.appendMessage({
    chatId: input.chatId,
    role: "user",
    content: input.userMessage,
  });

  const history: ORChatMessage[] = priorMessages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const messages = buildTutorMessages({
    documentText: input.documentText,
    conversationHistory: history,
    newUserMessage: input.userMessage,
  });

  const fullReply = await streamChatCompletion({
    apiKey,
    modelId: settings.selectedModelId,
    messages,
    onToken: input.onToken,
    signal: input.signal,
  });

  await chatRepository.appendMessage({
    chatId: input.chatId,
    role: "assistant",
    content: fullReply,
  });

  return fullReply;
}
