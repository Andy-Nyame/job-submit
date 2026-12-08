import assert from "node:assert/strict";
import test from "node:test";

import { roleForVerifiedIdentity, safeRedirectPath } from "./auth";

test("administrator role requires both the locked email and verification", () => {
  assert.equal(roleForVerifiedIdentity("nyameandy8@gmail.com", true), "ADMIN");
  assert.equal(roleForVerifiedIdentity("nyameandy8@gmail.com", false), "USER");
  assert.equal(roleForVerifiedIdentity("student@example.com", true), "USER");
});

test("redirects stay on this application", () => {
  assert.equal(safeRedirectPath("/app/library"), "/app/library");
  assert.equal(safeRedirectPath("//attacker.example"), "/app");
  assert.equal(safeRedirectPath("https://attacker.example"), "/app");
});
