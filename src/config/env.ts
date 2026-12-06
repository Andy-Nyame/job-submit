const MINIMUM_ACCESS_KEY_LENGTH = 12;
const MINIMUM_SESSION_SECRET_LENGTH = 32;

export interface AuthenticationConfiguration {
  accessKey: string;
  ownerKey: string;
  sessionSecret: string;
}

function configured(name: string) {
  const value = process.env[name]?.trim();
  return value ? value : null;
}

export function getAuthenticationConfiguration(): AuthenticationConfiguration {
  const accessKey = configured("MYEXAMPREP_OWNER_ACCESS_KEY");
  const sessionSecret = configured("MYEXAMPREP_SESSION_SECRET");
  const ownerKey = configured("MYEXAMPREP_OWNER_ID") ?? "primary-owner";

  if (!accessKey || accessKey.length < MINIMUM_ACCESS_KEY_LENGTH) {
    throw new Error(
      `MYEXAMPREP_OWNER_ACCESS_KEY must contain at least ${MINIMUM_ACCESS_KEY_LENGTH} characters.`,
    );
  }
  if (!sessionSecret || sessionSecret.length < MINIMUM_SESSION_SECRET_LENGTH) {
    throw new Error(
      `MYEXAMPREP_SESSION_SECRET must contain at least ${MINIMUM_SESSION_SECRET_LENGTH} characters.`,
    );
  }
  if (!/^[a-zA-Z0-9_-]{3,100}$/u.test(ownerKey)) {
    throw new Error("MYEXAMPREP_OWNER_ID contains unsupported characters.");
  }

  return { accessKey, ownerKey, sessionSecret };
}

export function isAuthenticationConfigured() {
  try {
    getAuthenticationConfiguration();
    return true;
  } catch {
    return false;
  }
}

export function isDocumentStorageConfigured() {
  return Boolean(configured("BLOB_READ_WRITE_TOKEN"));
}
