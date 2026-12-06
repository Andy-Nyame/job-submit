import type {
  AiAvailability,
  AiProvider,
  StructuredGenerationRequest,
  StructuredGenerationResponse,
} from "./provider";

export interface OllamaConfiguration {
  endpoint: string;
  model: string;
  timeoutMs: number;
}

interface OllamaTagsResponse {
  models?: Array<{ name?: string; model?: string }>;
}

function modelMatches(installed: string, configured: string) {
  return installed === configured || installed.split(":")[0] === configured.split(":")[0];
}

export class OllamaProvider implements AiProvider {
  constructor(
    private readonly configuration: OllamaConfiguration,
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  async checkAvailability(): Promise<AiAvailability> {
    const checkedAt = new Date().toISOString();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.configuration.timeoutMs);
    try {
      const response = await this.fetcher(
        new URL("/api/tags", this.configuration.endpoint),
        { cache: "no-store", signal: controller.signal },
      );
      if (!response.ok) {
        return this.result(checkedAt, true, false, `Ollama responded with HTTP ${response.status}.`);
      }
      const payload = (await response.json()) as OllamaTagsResponse;
      const installed = (payload.models ?? [])
        .flatMap((item) => [item.name, item.model])
        .filter((item): item is string => Boolean(item));
      const modelAvailable = installed.some((name) =>
        modelMatches(name, this.configuration.model),
      );
      return this.result(
        checkedAt,
        true,
        modelAvailable,
        modelAvailable
          ? `${this.configuration.model} is installed and ready.`
          : `Ollama is online, but ${this.configuration.model} is not installed.`,
      );
    } catch (error) {
      const timedOut = error instanceof Error && error.name === "AbortError";
      return this.result(
        checkedAt,
        false,
        false,
        timedOut
          ? "The Ollama availability check timed out."
          : "Ollama is offline or cannot be reached from this server.",
      );
    } finally {
      clearTimeout(timeout);
    }
  }

  async generateStructured<T, TSchema>(
    _request: StructuredGenerationRequest<TSchema>,
  ): Promise<StructuredGenerationResponse<T>> {
    throw new Error(
      "Structured educational generation is reserved for Phase 2. No document content was sent to Ollama.",
    );
  }

  private result(
    checkedAt: string,
    endpointReachable: boolean,
    modelAvailable: boolean,
    message: string,
  ): AiAvailability {
    return {
      available: endpointReachable && modelAvailable,
      checkedAt,
      endpointReachable,
      message,
      model: this.configuration.model,
      modelAvailable,
      provider: "ollama",
    };
  }
}
