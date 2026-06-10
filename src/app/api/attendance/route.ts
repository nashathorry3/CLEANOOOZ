import { NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";
import { differenceInMinutes } from "date-fns";
import { handler } from "@/lib/api";
import { ApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkInSchema } from "@/lib/validations";
import { audit } from "@/lib/audit";

/** GET /api/attendance – list records. Employees only see their own. */
export const GET = handler(async (req: NextRequest) => {
  const user = await requireUser();
  const { searchParams } = req.nextUrl;
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const employeeId = searchParams.get("employeeId");

  const where: Prisma.AttendanceWhereInput = {
    companyId: user.companyId,
    ...(user.role === "EMPLOYEE"
      ? { employeeId: user.employee?.id ?? "none" }
      : employeeId
        ? { employeeId }
        : {}),
    ...(from || to
      ? {
          checkIn: {
            ...(from && { gte: new Date(from) }),
            ...(to && { lte: new Date(to) }),
          },
        }
      : {}),
  };

  return prisma.attendance.findMany({
    where,
    orderBy: { checkIn: "desc" },
    take: 200,
    include: {
      employee: { select: { id: true, firstName: true, lastName: true } },
      job: { select: { id: true, title: true } },
    },
  });
});

/** POST /api/attendance – check in the current user's employee profile. */
export const POST = handler(async (req: NextRequest) => {
  const user = await requireUser();
  if (!user.employee) {
    throw new ApiError(400, "No employee profile linked to your account");
  }
  const data = checkInSchema.parse(await req.json());

  const open = await prisma.attendance.findFirst({
    where: { employeeId: user.employee.id, checkOut: null },
  });
  if (open) throw new ApiError(409, "Already checked in");

  if (data.jobId) {
    const job = await prisma.job.findFirst({
      where: { id: data.jobId, companyId: user.companyId },
    });
    if (!job) throw new ApiError(404, "Job not found");
  }

  const attendance = await prisma.attendance.create({
    data: {
      companyId: user.companyId,
      employeeId: user.employee.id,
      jobId: data.jobId || null,
      checkIn: new Date(),
      checkInLat: data.lat ?? null,
      checkInLng: data.lng ?? null,
    },
  });

  await audit({
    companyId: user.companyId,
    userId: user.id,
    action: "attendance.check_in",
    entity: "Attendance",
    entityId: attendance.id,
    metadata: { jobId: data.jobId ?? null },
  });

  return attendance;
});

/** PATCH /api/attendance – check out the open record. */
export const PATCH = handler(async (req: NextRequest) => {
  const user = await requireUser();
  if (!user.employee) {
    throw new ApiError(400, "No employee profile linked to your account");
  }
  const data = checkInSchema.parse(await req.json().catch(() => ({})));

  const open = await prisma.attendance.findFirst({
    where: { employeeId: user.employee.id, checkOut: null },
    orderBy: { checkIn: "desc" },
  });
  if (!open) throw new ApiError(409, "Not checked in");

  const now = new Date();
  const attendance = await prisma.attendance.update({
    where: { id: open.id },
    data: {
      checkOut: now,
      checkOutLat: data.lat ?? null,
      checkOutLng: data.lng ?? null,
      workedMinutes: differenceInMinutes(now, open.checkIn),
    },
  });

  await audit({
    companyId: user.companyId,
    userId: user.id,
    action: "attendance.check_out",
    entity: "Attendance",
    entityId: attendance.id,
    metadata: { workedMinutes: attendance.workedMinutes },
  });

  return attendance;
});
