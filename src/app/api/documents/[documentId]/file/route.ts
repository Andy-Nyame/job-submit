import { get } from "@vercel/blob";

import { requireOwnerForApi } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ documentId: string }> },
) {
  const owner = await requireOwnerForApi();
  if (!owner) return new Response("Not found", { status: 404 });
  const { documentId } = await context.params;
  const document = await prisma.uploadedDocument.findFirst({
    where: { id: documentId, userId: owner.id },
    select: { mimeType: true, originalFilename: true, storagePath: true },
  });
  if (!document) return new Response("Not found", { status: 404 });

  try {
    const blob = await get(document.storagePath, { access: "private" });
    if (!blob || blob.statusCode !== 200) return new Response("Not found", { status: 404 });
    const safeName = document.originalFilename.replace(/[^a-zA-Z0-9._ -]/gu, "_");
    return new Response(blob.stream, {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Disposition": `inline; filename="${safeName.replace(/["\\]/gu, "_")}"`,
        "Content-Type": document.mimeType,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
