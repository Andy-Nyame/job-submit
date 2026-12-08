import assert from "node:assert/strict";
import test from "node:test";

import { bestTopicIndexForQuestion, boundedSourceChunks, extractQuestionsFromPages } from "./pdf-intelligence";

test("preserves objective options and written question numbers", () => {
  const result = extractQuestionsFromPages([{ pageNumber: 2, text: "SECTION A\nAnswer all questions\n1. Which account records depreciation?\nA. Cash\nB. Accumulated depreciation\n2(a) Explain the straight-line method of depreciation." }]);
  assert.equal(result.questions.length, 2);
  assert.equal(result.questions[0].options.length, 2);
  assert.equal(result.questions[0].type, "SINGLE_ANSWER_MULTIPLE_CHOICE");
  assert.equal(result.questions[1].numberLabel, "2(a)");
  assert.equal(result.instructions.length, 2);
});

test("bounded chunks retain explicit page markers", () => {
  const chunks = boundedSourceChunks([{ pageNumber: 1, text: "a".repeat(20) }, { pageNumber: 2, text: "b".repeat(20) }], 70);
  assert.ok(chunks.length >= 1);
  assert.match(chunks[0].text, /SOURCE PAGE 1/u);
});

test("does not mistake an examination year or section boundary for a question", () => {
  const result = extractQuestionsFromPages([{ pageNumber: 1, text: "2025 END OF YEAR EXAMINATION\nSECTION A — OBJECTIVE QUESTIONS\n1. Which account is credited for depreciation?\nA. Cash\nB. Accumulated depreciation\nSECTION B — WRITTEN QUESTIONS\n2(a). Explain depreciation.\nEND OF PAPER" }]);
  assert.deepEqual(result.questions.map((question) => question.numberLabel), ["1", "2(a)"]);
  assert.doesNotMatch(result.questions[0].prompt, /SECTION B/u);
  assert.doesNotMatch(result.questions[1].prompt, /END OF PAPER/u);
});

test("links objective questions to a strongly matching lesson topic", () => {
  const topics = [{ learningObjectives: ["Explain annual depreciation"], relatedQuestionNumbers: [], title: "Depreciation in Accounting" }];
  assert.equal(bestTopicIndexForQuestion({ numberLabel: "1", prompt: "Which account is credited when recording annual depreciation on machinery?" }, topics), 0);
  assert.equal(bestTopicIndexForQuestion({ numberLabel: "9", prompt: "Name the capital of Ghana." }, topics), -1);
});
