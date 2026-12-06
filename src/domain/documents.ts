export const MAX_PDF_BYTES = 25 * 1024 * 1024;
export const PDF_MIME_TYPE = "application/pdf";

export const DOCUMENT_TYPES = [
  ["EXAMINATION_PAPER", "Examination paper"],
  ["LECTURE_NOTES", "Lecture notes"],
  ["TEXTBOOK", "Textbook"],
  ["MARKING_SCHEME", "Marking scheme"],
  ["REVISION_MATERIAL", "Revision material"],
  ["OTHER", "Other educational material"],
] as const;

export type DocumentTypeValue = (typeof DOCUMENT_TYPES)[number][0];

export interface DocumentUploadInput {
  academicLevel: string | null;
  documentId: string;
  examinationYear: number | null;
  institution: string | null;
  originalFilename: string;
  subject: string;
  title: string;
  type: DocumentTypeValue;
}

export class DocumentValidationError extends Error {}

function boundedText(value: unknown, label: string, maximum: number) {
  if (typeof value !== "string") throw new DocumentValidationError(`${label} is required.`);
  const normalized = value.trim().replace(/\s+/gu, " ");
  if (!normalized || normalized.length > maximum) {
    throw new DocumentValidationError(`${label} must be between 1 and ${maximum} characters.`);
  }
  return normalized;
}

function optionalText(value: unknown, label: string, maximum: number) {
  if (value === undefined || value === null || value === "") return null;
  return boundedText(value, label, maximum);
}

export function validateDocumentUpload(value: unknown): DocumentUploadInput {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new DocumentValidationError("Upload details are invalid.");
  }

  const documentId = Reflect.get(value, "documentId");
  const type = Reflect.get(value, "type");
  const rawYear = Reflect.get(value, "examinationYear");
  if (typeof documentId !== "string" || !/^[0-9a-f-]{36}$/iu.test(documentId)) {
    throw new DocumentValidationError("The document identifier is invalid.");
  }
  if (!DOCUMENT_TYPES.some(([candidate]) => candidate === type)) {
    throw new DocumentValidationError("Choose a supported document category.");
  }

  let examinationYear: number | null = null;
  if (rawYear !== "" && rawYear !== null && rawYear !== undefined) {
    examinationYear = Number(rawYear);
    if (!Number.isInteger(examinationYear) || examinationYear < 1900 || examinationYear > 2100) {
      throw new DocumentValidationError("Examination year must be between 1900 and 2100.");
    }
  }

  return {
    academicLevel: optionalText(Reflect.get(value, "academicLevel"), "Academic level", 120),
    documentId,
    examinationYear,
    institution: optionalText(Reflect.get(value, "institution"), "Institution", 200),
    originalFilename: boundedText(Reflect.get(value, "originalFilename"), "Filename", 255),
    subject: boundedText(Reflect.get(value, "subject"), "Subject", 160),
    title: boundedText(Reflect.get(value, "title"), "Title", 240),
    type: type as DocumentTypeValue,
  };
}

export function validatePdfFile(file: { name: string; size: number; type: string }) {
  if (file.type !== PDF_MIME_TYPE || !file.name.toLowerCase().endsWith(".pdf")) {
    throw new DocumentValidationError("Select a PDF file.");
  }
  if (file.size <= 0) throw new DocumentValidationError("The selected PDF is empty.");
  if (file.size > MAX_PDF_BYTES) {
    throw new DocumentValidationError("The PDF must be 25 MB or smaller.");
  }
}

export function documentStoragePath(documentId: string) {
  return `myexamprep/documents/${documentId}/original.pdf`;
}

export function subjectSlug(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, "-")
    .replace(/^-|-$/gu, "")
    .slice(0, 180) || "subject";
}
