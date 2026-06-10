import { NextRequest } from "next/server";
import { handler } from "@/lib/api";
import { ApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createAdminClient, STORAGE_BUCKET } from "@/lib/supabase/admin";

type Ctx = { params: Promise<{ id: string }> };

const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

/**
 * POST /api/jobs/:id/photos – multipart upload of a before/after photo.
 * Fields: file (image), type ("BEFORE" | "AFTER"), caption (optional)
 */
export const POST = handler(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;

  const job = await prisma.job.findFirst({
    where: { id, companyId: user.companyId },
    include: { report: true },
  });
  if (!job) throw new ApiError(404, "Job not found");

  const form = await req.formData();
  const file = form.get("file");
  const type = form.get("type");
  const caption = form.get("caption");

  if (!(file instanceof File)) throw new ApiError(400, "Missing file");
  if (type !== "BEFORE" && type !== "AFTER") {
    throw new ApiError(400, "type must be BEFORE or AFTER");
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new ApiError(400, "Only JPEG, PNG and WebP images are allowed");
  }
  if (file.size > MAX_PHOTO_BYTES) throw new ApiError(400, "Image too large (max 10 MB)");

  const report =
    job.report ?? (await prisma.jobReport.create({ data: { jobId: job.id } }));

  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const storagePath = `${user.companyId}/jobs/${job.id}/${type.toLowerCase()}-${Date.now()}.${ext}`;

  const admin = createAdminClient();
  const { error } = await admin.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, Buffer.from(await file.arrayBuffer()), {
      contentType: file.type,
    });
  if (error) throw new ApiError(500, `Upload failed: ${error.message}`);

  return prisma.photo.create({
    data: {
      reportId: report.id,
      type,
      storagePath,
      caption: typeof caption === "string" && caption ? caption : null,
    },
  });
});

/** GET /api/jobs/:id/photos – photos with short-lived signed URLs. */
export const GET = handler(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;

  const job = await prisma.job.findFirst({
    where: { id, companyId: user.companyId },
    include: { report: { include: { photos: true } } },
  });
  if (!job) throw new ApiError(404, "Job not found");

  const photos = job.report?.photos ?? [];
  if (photos.length === 0) return [];

  const admin = createAdminClient();
  const { data: signed, error } = await admin.storage
    .from(STORAGE_BUCKET)
    .createSignedUrls(
      photos.map((p) => p.storagePath),
      60 * 60
    );
  if (error) throw new ApiError(500, error.message);

  return photos.map((photo, i) => ({ ...photo, url: signed?.[i]?.signedUrl ?? null }));
});
