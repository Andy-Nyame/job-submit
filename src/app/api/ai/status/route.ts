import { NextResponse } from "next/server";

import { requireOwnerForApi } from "@/server/auth/session";
import { checkUserOllama } from "@/server/ai/status";

export const dynamic = "force-dynamic";

export async function GET() {
  const owner = await requireOwnerForApi();
  if (!owner) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  return NextResponse.json(await checkUserOllama(owner.id));
}
