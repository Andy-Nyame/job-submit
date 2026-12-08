import "server-only";

import { createHash } from "node:crypto";
import { get } from "@vercel/blob";
import { extractText, extractTextItems, getDocumentProxy, getMeta, inspectPages } from "unpdf";

export interface PdfPageResult {
  correctedText: null;
  extractionStatus: "EXTRACTED" | "EMPTY" | "IMAGE_ONLY" | "NEEDS_REVIEW";
  hasImages: boolean;
  imageCoverageBasisPoints: number;
  invisibleTextLength: number;
  layoutData: { items: Array<{ fontSize: number; hasEOL: boolean; str: string; x: number; y: number }> };
  pageNumber: number;
  plainText: string;
  textChecksum: string;
}

export interface PdfWarningResult {
  code: string;
  message: string;
  pageNumber: number | null;
}

export async function extractPrivatePdf(storagePath: string) {
  const stored = await get(storagePath, { access: "private" });
  if (!stored || stored.statusCode !== 200) throw new Error("The private source PDF could not be read.");
  const bytes = new Uint8Array(await new Response(stored.stream).arrayBuffer());
  const checksum = createHash("sha256").update(bytes).digest("hex");
  let document;
  try {
    document = await getDocumentProxy(bytes);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown PDF error";
    if (/password/iu.test(message)) throw new Error("PASSWORD_PROTECTED_PDF", { cause: error });
    throw new Error("CORRUPTED_OR_UNSUPPORTED_PDF", { cause: error });
  }

  try {
    const [textResult, itemResult, inspection, metadata] = await Promise.all([
      extractText(document, { mergePages: false }),
      extractTextItems(document),
      inspectPages(document),
      getMeta(document, { parseDates: true }),
    ]);
    const textPages = Array.isArray(textResult.text) ? textResult.text : [textResult.text];
    const warnings: PdfWarningResult[] = [];
    const pages: PdfPageResult[] = textPages.map((rawText, index) => {
      const pageNumber = index + 1;
      const text = rawText.trim();
      const inspected = inspection.pages[index];
      const imageCoverageBasisPoints = Math.round((inspected?.imageCoverage ?? 0) * 10_000);
      const hasImages = (inspected?.imageCount ?? 0) > 0;
      let extractionStatus: PdfPageResult["extractionStatus"] = "EXTRACTED";
      if (!text && !hasImages) {
        extractionStatus = "EMPTY";
        warnings.push({ code: "EMPTY_PAGE", message: "No readable text or images were found on this page.", pageNumber });
      } else if ((inspected?.textLength ?? text.length) < 20 && imageCoverageBasisPoints >= 3500) {
        extractionStatus = "IMAGE_ONLY";
        warnings.push({ code: "OCR_REQUIRED", message: "This page appears scanned or image-only. OCR is unavailable; enter or correct its text manually.", pageNumber });
      } else if (/\uFFFD/u.test(text)) {
        extractionStatus = "NEEDS_REVIEW";
        warnings.push({ code: "UNREADABLE_GLYPHS", message: "Some glyphs or mathematical expressions could not be decoded reliably.", pageNumber });
      }
      if (/\b(diagram|figure|illustration|graph)\b/iu.test(text) && !hasImages) {
        warnings.push({ code: "MISSING_DIAGRAM", message: "The text references a diagram, but no embedded page image was detected.", pageNumber });
      }
      const items = (itemResult.items[index] ?? []).slice(0, 5000).map(({ fontSize, hasEOL, str, x, y }) => ({ fontSize, hasEOL, str, x, y }));
      return {
        correctedText: null,
        extractionStatus,
        hasImages,
        imageCoverageBasisPoints,
        invisibleTextLength: inspected?.invisibleTextLength ?? 0,
        layoutData: { items },
        pageNumber,
        plainText: text,
        textChecksum: createHash("sha256").update(text).digest("hex"),
      };
    });
    if (pages.some((page) => page.extractionStatus !== "EXTRACTED")) {
      warnings.push({ code: "INCOMPLETE_EXTRACTION", message: "At least one page needs review. Unreadable pages were retained and not silently omitted.", pageNumber: null });
    }
    return {
      checksum,
      metadata: {
        author: metadata.info.Author ?? null,
        encrypted: Boolean(metadata.info.EncryptFilterName),
        format: metadata.info.PDFFormatVersion,
        title: metadata.info.Title ?? null,
      },
      pageCount: document.numPages,
      pages,
      plainText: pages.map((page) => `--- Page ${page.pageNumber} ---\n${page.plainText}`).join("\n\n"),
      warnings,
    };
  } finally {
    await (document as unknown as { destroy?: () => Promise<void> }).destroy?.();
  }
}
