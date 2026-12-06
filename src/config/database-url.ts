const DEFAULT_DATABASE_SCHEMA = "myexamprep";

export function myExamPrepDatabaseSchema() {
  const configuredSchema = process.env.DATABASE_SCHEMA?.trim();
  const schema = configuredSchema || DEFAULT_DATABASE_SCHEMA;

  if (!/^[a-z][a-z0-9_]{0,62}$/u.test(schema)) {
    throw new Error("DATABASE_SCHEMA must be a lowercase PostgreSQL identifier.");
  }

  return schema;
}

export function databaseUrlForMyExamPrep(source: string) {
  const url = new URL(source);
  const schema = myExamPrepDatabaseSchema();

  url.searchParams.set("schema", schema);
  return url.toString();
}

export { DEFAULT_DATABASE_SCHEMA };
