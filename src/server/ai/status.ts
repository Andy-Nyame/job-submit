import "server-only";

import { getPreferences } from "@/server/settings/preferences";

import { OllamaProvider } from "./ollama";

export async function checkUserOllama(userId: string) {
  const preferences = await getPreferences(userId);
  return new OllamaProvider({
    endpoint: preferences.ollamaEndpoint,
    model: preferences.ollamaModel,
    timeoutMs: preferences.ollamaTimeoutMs,
  }).checkAvailability();
}
