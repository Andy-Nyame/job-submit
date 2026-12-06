import assert from "node:assert/strict";
import test from "node:test";

import {
  accessKeysMatch,
  createOwnerSessionToken,
  readOwnerSessionToken,
} from "./session-token";

const secret = "a-session-secret-that-is-long-enough-for-tests";

test("owner sessions are signed, expire, and reject tampering", () => {
  const token = createOwnerSessionToken("owner-one", secret, 1_000);
  assert.equal(readOwnerSessionToken(token, secret, 2_000)?.ownerKey, "owner-one");
  assert.equal(readOwnerSessionToken(`${token}x`, secret, 2_000), null);
  assert.equal(
    readOwnerSessionToken(token, secret, 8 * 24 * 60 * 60 * 1000),
    null,
  );
});

test("access keys use a constant-time digest comparison", () => {
  assert.equal(accessKeysMatch("correct-key", "correct-key"), true);
  assert.equal(accessKeysMatch("incorrect", "correct-key"), false);
});
