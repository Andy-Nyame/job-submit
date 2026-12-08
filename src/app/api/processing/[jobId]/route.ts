import { NextResponse } from "next/server";
import { z } from "zod";

import { requireUserForApi } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";
import { processDocumentJob } from "@/server/processing/pipeline";

const actionSchema = z.object({ action: z.enum(["cancel", "retry", "run"]) });

export async function GET(_request: Request, context: { params: Promise<{ jobId: string }> }) {
  const user = await requireUserForApi();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { jobId } = await context.params;
  const job = await prisma.documentProcessingJob.findFirst({ where: { id: jobId, userId: user.id }, include: { errors: { orderBy: { createdAt: "desc" }, take: 5 } } });
  return job ? NextResponse.json(job) : NextResponse.json({ error: "Not found." }, { status: 404 });
}

export async function PATCH(request: Request, context: { params: Promise<{ jobId: string }> }) {
  const user = await requireUserForApi();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  const { jobId } = await context.params;
  const job = await prisma.documentProcessingJob.findFirst({ where: { id: jobId, userId: user.id } });
  if (!job) return NextResponse.json({ error: "Not found." }, { status: 404 });

  if (parsed.data.action === "cancel") {
    if (job.status === "PENDING") await prisma.documentProcessingJob.update({ where: { id: job.id }, data: { currentStage: "Cancelled", finishedAt: new Date(), status: "CANCELLED" } });
    if (job.status === "RUNNING") await prisma.documentProcessingJob.update({ where: { id: job.id }, data: { cancelRequestedAt: new Date(), currentStage: "Cancellation requested" } });
  }
  if (parsed.data.action === "retry" && ["FAILED", "CANCELLED"].includes(job.status)) {
    await prisma.documentProcessingJob.update({ where: { id: job.id }, data: { cancelRequestedAt: null, currentStage: "Waiting to resume from persisted work", finishedAt: null, status: "PENDING" } });
  }
  if (parsed.data.action === "run" && job.status === "PENDING") {
    const claimed = await prisma.documentProcessingJob.updateMany({ where: { id: job.id, status: "PENDING", userId: user.id }, data: { attempts: { increment: 1 }, currentStage: "Starting", heartbeatAt: new Date(), startedAt: new Date(), status: "RUNNING" } });
    if (claimed.count === 1) await processDocumentJob(job.id);
  }
  return NextResponse.json({ ok: true });
}
