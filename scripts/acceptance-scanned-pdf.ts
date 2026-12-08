import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { del, put } from "@vercel/blob";

import { extractPrivatePdf } from "../src/server/pdf/extract";

const STORAGE_PATH = "myexamprep/acceptance/image-only-page.pdf";

async function main() {
  const bytes = await readFile("tmp/pdfs/image-only-page.pdf");
  await put(STORAGE_PATH, bytes, { access: "private", addRandomSuffix: false });
  try {
    const extracted = await extractPrivatePdf(STORAGE_PATH);
    const warningCodes = extracted.warnings.map((warning) => warning.code);
    assert.ok(warningCodes.includes("OCR_REQUIRED"));
    assert.ok(warningCodes.includes("INCOMPLETE_EXTRACTION"));
    assert.equal(extracted.pages[0]?.extractionStatus, "IMAGE_ONLY");
    console.log(JSON.stringify({
      extractionStatus: extracted.pages[0]?.extractionStatus,
      ocrAvailable: false,
      pages: extracted.pageCount,
      warningCodes,
    }, null, 2));
  } finally {
    await del(STORAGE_PATH);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
