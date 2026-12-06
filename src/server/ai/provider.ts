export interface AiAvailability {
  available: boolean;
  checkedAt: string;
  endpointReachable: boolean;
  message: string;
  model: string;
  modelAvailable: boolean;
  provider: "ollama";
}

export interface StructuredGenerationRequest<TSchema> {
  input: string;
  operation: string;
  schema: TSchema;
  systemInstruction: string;
}

export interface StructuredGenerationResponse<T> {
  generated: true;
  model: string;
  provider: "ollama";
  value: T;
}

export interface AiProvider {
  checkAvailability(): Promise<AiAvailability>;
  generateStructured<T, TSchema>(
    request: StructuredGenerationRequest<TSchema>,
  ): Promise<StructuredGenerationResponse<T>>;
}
