import assert from "node:assert/strict";
import test from "node:test";

import { databaseUrlForMyExamPrep } from "./database-url";

test("database connections are isolated to the myExamPrep schema", () => {
  const result = new URL(
    databaseUrlForMyExamPrep("postgresql://user:secret@db.example.test/app?sslmode=require"),
  );
  assert.equal(result.searchParams.get("schema"), "myexamprep");
  assert.equal(result.searchParams.get("sslmode"), "require");
});
