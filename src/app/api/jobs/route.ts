import { NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";
import { handler } from "@/lib/api";
import { ApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { jobSchema } from "@/lib/validations";
import { audit } from "@/lib/audit";

export const GET = handler(async (req: NextRequest) => {
  const user = await requireUser();
  const { searchParams } = req.nextUrl;
  const search = searchParams.get("search")?.trim();
  const status = searchParams.get("status");
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const where: Prisma.JobWhereInput = {
    companyId: user.companyId,
    ...(status && status !== "all"
      ? { status: status as Prisma.JobWhereInput["status"] }
      : {}),
    ...(from || to
      ? {
          scheduledAt: {
            ...(from && { gte: new Date(from) }),
            ...(to && { lte: new Date(to) }),
          },
        }
      : {}),
    ...(search && {
      OR: [
        { title: { contains: search, mode: "insensitive" } },
        { client: { companyName: { contains: search, mode: "insensitive" } } },
      ],
    }),
    // Employees only see jobs they are assigned to
    ...(user.role === "EMPLOYEE" && user.employee
      ? { assignments: { some: { employeeId: user.employee.id } } }
      : {}),
  };

  return prisma.job.findMany({
    where,
    orderBy: { scheduledAt: "desc" },
    take: 500,
    include: {
      client: { select: { id: true, companyName: true } },
      assignments: {
        include: {
          employee: { select: { id: true, firstName: true, lastName: true } },
        },
      },
    },
  });
});

export const POST = handler(async (req: NextRequest) => {
  const user = await requireUser("MANAGER");
  const { employeeIds, ...data } = jobSchema.parse(await req.json());

  // Guard against cross-tenant references
  const client = await prisma.client.findFirst({
    where: { id: data.clientId, companyId: user.companyId },
  });
  if (!client) throw new ApiError(404, "Client not found");

  const job = await prisma.job.create({
    data: {
      ...data,
      companyId: user.companyId,
      address: data.address || client.address,
      assignments: employeeIds?.length
        ? {
            create: employeeIds.map((employeeId) => ({ employeeId })),
          }
        : undefined,
    },
    include: {
      client: { select: { id: true, companyName: true } },
      assignments: { include: { employee: true } },
    },
  });

  await audit({
    companyId: user.companyId,
    userId: user.id,
    action: "job.created",
    entity: "Job",
    entityId: job.id,
    metadata: { title: job.title, client: client.companyName },
  });

  return job;
});
