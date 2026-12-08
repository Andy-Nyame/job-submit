import { NextResponse } from "next/server";

import { requireUserForApi } from "@/server/auth/session";
import { completeDocumentUpload } from "@/server/documents/documents";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const user = await requireUserForApi();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  try {
    const body = (await request.json()) as unknown;
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      throw new Error("Invalid upload completion request.");
    }
    const documentId = Reflect.get(body, "documentId");
    const pathname = Reflect.get(body, "pathname");
    if (typeof documentId !== "string" || typeof pathname !== "string") {
      throw new Error("Invalid upload completion request.");
    }
    const job = await completeDocumentUpload({ documentId, pathname, userId: user.id });
    return NextResponse.json({ completed: true, jobId: job.id });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The private upload could not be finalized.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
