import { createHmac, timingSafeEqual } from "node:crypto";

export interface OwnerSession {
  expiresAt: number;
  ownerKey: string;
}

function sign(value: string, secret: string) {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

export function createOwnerSessionToken(
  ownerKey: string,
  secret: string,
  now = Date.now(),
) {
  const session: OwnerSession = {
    expiresAt: now + 7 * 24 * 60 * 60 * 1000,
    ownerKey,
  };
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  return `${payload}.${sign(payload, secret)}`;
}

export function readOwnerSessionToken(
  token: string | undefined,
  secret: string,
  now = Date.now(),
): OwnerSession | null {
  if (!token || token.length > 1_000) return null;
  const [payload, suppliedSignature, extra] = token.split(".");
  if (!payload || !suppliedSignature || extra) return null;

  const expectedSignature = sign(payload, secret);
  const supplied = Buffer.from(suppliedSignature);
  const expected = Buffer.from(expectedSignature);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    );
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return null;
    }
    const expiresAt = Reflect.get(parsed, "expiresAt");
    const ownerKey = Reflect.get(parsed, "ownerKey");
    if (
      typeof expiresAt !== "number" ||
      expiresAt <= now ||
      typeof ownerKey !== "string" ||
      !/^[a-zA-Z0-9_-]{3,100}$/u.test(ownerKey)
    ) {
      return null;
    }
    return { expiresAt, ownerKey };
  } catch {
    return null;
  }
}

export function accessKeysMatch(supplied: string, expected: string) {
  const suppliedDigest = createHmac("sha256", expected).update(supplied).digest();
  const expectedDigest = createHmac("sha256", expected).update(expected).digest();
  return timingSafeEqual(suppliedDigest, expectedDigest);
}
