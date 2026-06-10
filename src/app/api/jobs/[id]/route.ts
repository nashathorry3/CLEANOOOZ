import { NextRequest } from "next/server";
import { handler } from "@/lib/api";
import { ApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { jobUpdateSchema } from "@/lib/validations";
import { audit } from "@/lib/audit";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  const job = await prisma.job.findFirst({
    where: { id, companyId: user.companyId },
    include: {
      client: true,
      assignments: { include: { employee: true } },
      report: { include: { photos: true } },
      attendances: { include: { employee: true } },
    },
  });
  if (!job) throw new ApiError(404, "Job not found");
  return job;
});

export const PATCH = handler(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;

  const existing = await prisma.job.findFirst({
    where: { id, companyId: user.companyId },
    include: { assignments: true },
  });
  if (!existing) throw new ApiError(404, "Job not found");

  const { employeeIds, ...data } = jobUpdateSchema.parse(await req.json());

  // Employees may only change the status of jobs assigned to them
  if (user.role === "EMPLOYEE") {
    const isAssigned =
      user.employee &&
      existing.assignments.some((a) => a.employeeId === user.employee!.id);
    if (!isAssigned) throw new ApiError(403, "Not assigned to this job");
    const onlyStatus = Object.keys(data).every((k) => k === "status");
    if (!onlyStatus || employeeIds) {
      throw new ApiError(403, "Employees can only update job status");
    }
  }

  const job = await prisma.job.update({
    where: { id },
    data: {
      ...data,
      ...(employeeIds !== undefined && {
        assignments: {
          deleteMany: {},
          create: employeeIds.map((employeeId) => ({ employeeId })),
        },
      }),
    },
    include: {
      client: { select: { id: true, companyName: true } },
      assignments: { include: { employee: true } },
    },
  });

  await audit({
    companyId: user.companyId,
    userId: user.id,
    action:
      data.status && data.status !== existing.status
        ? "job.status_changed"
        : "job.updated",
    entity: "Job",
    entityId: job.id,
    metadata: {
      title: job.title,
      ...(data.status && { from: existing.status, to: data.status }),
    },
  });

  return job;
});

export const DELETE = handler(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireUser("MANAGER");
  const { id } = await params;
  const job = await prisma.job.findFirst({
    where: { id, companyId: user.companyId },
  });
  if (!job) throw new ApiError(404, "Job not found");

  await prisma.job.delete({ where: { id } });

  await audit({
    companyId: user.companyId,
    userId: user.id,
    action: "job.deleted",
    entity: "Job",
    entityId: id,
    metadata: { title: job.title },
  });

  return { ok: true };
});
