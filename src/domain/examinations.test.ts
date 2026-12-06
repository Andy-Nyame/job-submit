import assert from "node:assert/strict";
import test from "node:test";

import { ATTEMPT_STATES, QUESTION_TYPES, isNestedQuestionLabel } from "./examinations";

test("exam contracts cover required question and attempt variants", () => {
  assert.equal(QUESTION_TYPES.length, 10);
  assert.deepEqual(ATTEMPT_STATES.slice(-3), ["PARTIALLY_MARKED", "COMPLETED", "ABANDONED"]);
  assert.equal(isNestedQuestionLabel("1(b)(ii)"), true);
  assert.equal(isNestedQuestionLabel("Section A"), false);
});
