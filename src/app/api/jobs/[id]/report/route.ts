import { NextRequest } from "next/server";
import { handler } from "@/lib/api";
import { ApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAdminClient, STORAGE_BUCKET } from "@/lib/supabase/admin";
import { reportSchema } from "@/lib/validations";
import { audit } from "@/lib/audit";

type Ctx = { params: Promise<{ id: string }> };

async function findJob(id: string, companyId: string) {
  const job = await prisma.job.findFirst({
    where: { id, companyId },
    include: { report: { include: { photos: true } } },
  });
  if (!job) throw new ApiError(404, "Job not found");
  return job;
}

export const GET = handler(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  const job = await findJob(id, user.companyId);
  return job.report;
});

/** PUT – create or update the completion report for a job. */
export const PUT = handler(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  const job = await findJob(id, user.companyId);
  const data = reportSchema.parse(await req.json());

  let signaturePath: string | undefined;
  if (data.signatureDataUrl) {
    const base64 = data.signatureDataUrl.split(",")[1];
    if (!base64) throw new ApiError(400, "Invalid signature image");
    const buffer = Buffer.from(base64, "base64");
    if (buffer.byteLength > 1_000_000) {
      throw new ApiError(400, "Signature image too large");
    }
    signaturePath = `${user.companyId}/signatures/${job.id}.png`;
    const admin = createAdminClient();
    const { error } = await admin.storage
      .from(STORAGE_BUCKET)
      .upload(signaturePath, buffer, { contentType: "image/png", upsert: true });
    if (error) throw new ApiError(500, `Signature upload failed: ${error.message}`);
  }

  const report = await prisma.jobReport.upsert({
    where: { jobId: job.id },
    create: {
      jobId: job.id,
      employeeNotes: data.employeeNotes ?? null,
      signedBy: data.signedBy ?? null,
      ...(signaturePath && { signaturePath, signedAt: new Date() }),
    },
    update: {
      employeeNotes: data.employeeNotes ?? undefined,
      signedBy: data.signedBy ?? undefined,
      ...(signaturePath && { signaturePath, signedAt: new Date() }),
    },
    include: { photos: true },
  });

  await audit({
    companyId: user.companyId,
    userId: user.id,
    action: "report.saved",
    entity: "JobReport",
    entityId: report.id,
    metadata: { jobId: job.id, jobTitle: job.title },
  });

  return report;
});
