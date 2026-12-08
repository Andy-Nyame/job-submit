export interface AiAvailability {
  available: boolean;
  checkedAt: string;
  endpointReachable: boolean;
  message: string;
  model: string;
  modelAvailable: boolean;
  provider: "ollama";
}

export interface StructuredGenerationRequest<T> {
  input: string;
  maxOutputTokens?: number;
  operation: string;
  schema: z.ZodType<T>;
  systemInstruction: string;
}

export interface StructuredGenerationResponse<T> {
  durationMs: number;
  generated: true;
  model: string;
  provider: "ollama";
  value: T;
  usage: { inputTokens?: number; outputTokens?: number };
}

export interface AiProvider {
  checkAvailability(): Promise<AiAvailability>;
  generateStructured<T>(
    request: StructuredGenerationRequest<T>,
  ): Promise<StructuredGenerationResponse<T>>;
}
import type { z } from "zod";
