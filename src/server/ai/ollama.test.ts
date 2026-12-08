import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";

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

test("structured generation validates Ollama JSON", async () => {
  const provider = new OllamaProvider(
    { endpoint: "http://127.0.0.1:11434", model: "qwen3:4b", timeoutMs: 500 },
    async () => new Response(JSON.stringify({ message: { content: '{"title":"Depreciation"}' }, eval_count: 8 })),
  );
  const result = await provider.generateStructured({ input: "bounded source", operation: "notes", schema: z.object({ title: z.string() }), systemInstruction: "Teach." });
  assert.equal(result.value.title, "Depreciation");
  assert.equal(result.usage.outputTokens, 8);
});
