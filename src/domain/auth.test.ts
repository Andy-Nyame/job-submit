import assert from "node:assert/strict";
import test from "node:test";

import {
  oauthCallbackError,
  oauthCallbackUrl,
  roleForVerifiedIdentity,
  safeApplicationOrigin,
  safeRedirectPath,
  validatedOAuthAuthorizeUrl,
} from "./auth";

test("administrator role requires both the locked email and verification", () => {
  assert.equal(roleForVerifiedIdentity("nyameandy8@gmail.com", true), "ADMIN");
  assert.equal(roleForVerifiedIdentity("nyameandy8@gmail.com", false), "USER");
  assert.equal(roleForVerifiedIdentity("student@example.com", true), "USER");
});

test("redirects stay on this application", () => {
  assert.equal(safeRedirectPath("/app/library"), "/app/library");
  assert.equal(safeRedirectPath("//attacker.example"), "/app");
  assert.equal(safeRedirectPath("/\\attacker.example"), "/app");
  assert.equal(safeRedirectPath("https://attacker.example"), "/app");
});

test("OAuth callbacks keep return paths local", () => {
  assert.equal(
    oauthCallbackUrl("https://myexamprep.example", "/app/library"),
    "https://myexamprep.example/auth/callback?next=%2Fapp%2Flibrary",
  );
  assert.equal(
    oauthCallbackUrl("https://myexamprep.example", "https://attacker.example"),
    "https://myexamprep.example/auth/callback?next=%2Fapp",
  );
  assert.equal(safeApplicationOrigin("javascript:alert(1)"), "http://127.0.0.1:3000");
});

test("OAuth cancellation is distinguished from provider failures", () => {
  assert.equal(oauthCallbackError(new URLSearchParams("error=access_denied")), "oauth-cancelled");
  assert.equal(oauthCallbackError(new URLSearchParams("error=server_error")), "oauth");
  assert.equal(oauthCallbackError(new URLSearchParams()), null);
});

test("OAuth initiation only redirects through the configured Supabase origin", () => {
  assert.equal(
    validatedOAuthAuthorizeUrl(
      "https://project.supabase.co/auth/v1/authorize?provider=google",
      "https://project.supabase.co",
    ),
    "https://project.supabase.co/auth/v1/authorize?provider=google",
  );
  assert.equal(
    validatedOAuthAuthorizeUrl("https://attacker.example/authorize", "https://project.supabase.co"),
    null,
  );
});
