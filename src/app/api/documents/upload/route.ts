import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";

import {
  MAX_PDF_BYTES,
  PDF_MIME_TYPE,
  documentStoragePath,
  validateDocumentUpload,
} from "@/domain/documents";
import { requireOwnerForApi } from "@/server/auth/session";
import { registerDocumentUpload } from "@/server/documents/documents";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const owner = await requireOwnerForApi();
  if (!owner) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  try {
    const body = (await request.json()) as HandleUploadBody;
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const input = validateDocumentUpload(
          clientPayload ? (JSON.parse(clientPayload) as unknown) : null,
        );
        if (pathname !== documentStoragePath(input.documentId)) {
          throw new Error("Invalid private upload path.");
        }
        await registerDocumentUpload(owner.id, input);
        return {
          addRandomSuffix: false,
          allowedContentTypes: [PDF_MIME_TYPE],
          allowOverwrite: false,
          maximumSizeInBytes: MAX_PDF_BYTES,
          validUntil: Date.now() + 15 * 60 * 1000,
        };
      },
    });
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "The PDF upload could not be authorized.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
