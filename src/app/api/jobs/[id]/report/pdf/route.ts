import { NextRequest, NextResponse } from "next/server";
import { handler } from "@/lib/api";
import { ApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAdminClient, STORAGE_BUCKET } from "@/lib/supabase/admin";
import { renderReportPdf } from "@/lib/pdf/report-pdf";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;

  const job = await prisma.job.findFirst({
    where: { id, companyId: user.companyId },
    include: { client: true, company: true, report: { include: { photos: true } } },
  });
  if (!job) throw new ApiError(404, "Job not found");
  if (!job.report) throw new ApiError(404, "No report for this job yet");

  const admin = createAdminClient();
  const sign = async (path: string | null) => {
    if (!path) return null;
    const { data } = await admin.storage
      .from(STORAGE_BUCKET)
      .createSignedUrl(path, 60 * 10);
    return data?.signedUrl ?? null;
  };

  const beforeUrls = (
    await Promise.all(
      job.report.photos.filter((p) => p.type === "BEFORE").map((p) => sign(p.storagePath))
    )
  ).filter((u): u is string => !!u);
  const afterUrls = (
    await Promise.all(
      job.report.photos.filter((p) => p.type === "AFTER").map((p) => sign(p.storagePath))
    )
  ).filter((u): u is string => !!u);

  const pdf = await renderReportPdf({
    job,
    report: job.report,
    company: job.company,
    beforeUrls,
    afterUrls,
    signatureUrl: await sign(job.report.signaturePath),
  });

  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="report-${job.id}.pdf"`,
    },
  });
});
