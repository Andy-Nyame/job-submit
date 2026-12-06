import assert from "node:assert/strict";
import test from "node:test";

import { OllamaProvider } from "./ollama";

test("Ollama availability distinguishes endpoint and model state", async () => {
  const provider = new OllamaProvider(
    { endpoint: "http://127.0.0.1:11434", model: "qwen3:4b", timeoutMs: 500 },
    async () => new Response(JSON.stringify({ models: [{ name: "qwen3:4b" }] })),
  );
  const status = await provider.checkAvailability();
  assert.equal(status.available, true);
  assert.equal(status.modelAvailable, true);
});

test("Phase 1 never sends generation requests", async () => {
  const provider = new OllamaProvider({ endpoint: "http://127.0.0.1:11434", model: "qwen3:4b", timeoutMs: 50 });
  await assert.rejects(
    provider.generateStructured({ input: "private PDF", operation: "notes", schema: {}, systemInstruction: "" }),
    /Phase 2/u,
  );
});
