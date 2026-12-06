import assert from "node:assert/strict";
import test from "node:test";

import {
  MAX_PDF_BYTES,
  documentStoragePath,
  validateDocumentUpload,
  validatePdfFile,
} from "./documents";

test("PDF validation checks extension, MIME type, and size", () => {
  assert.doesNotThrow(() => validatePdfFile({ name: "paper.pdf", size: 20, type: "application/pdf" }));
  assert.throws(() => validatePdfFile({ name: "paper.png", size: 20, type: "image/png" }));
  assert.throws(() => validatePdfFile({ name: "paper.pdf", size: MAX_PDF_BYTES + 1, type: "application/pdf" }));
});

test("document metadata is normalized without inventing values", () => {
  const result = validateDocumentUpload({
    documentId: "11111111-1111-4111-8111-111111111111",
    examinationYear: "2026",
    originalFilename: "exam.pdf",
    subject: "  Educational   Psychology ",
    title: " Final paper ",
    type: "EXAMINATION_PAPER",
  });
  assert.equal(result.subject, "Educational Psychology");
  assert.equal(result.examinationYear, 2026);
  assert.equal(documentStoragePath(result.documentId), "myexamprep/documents/11111111-1111-4111-8111-111111111111/original.pdf");
});
