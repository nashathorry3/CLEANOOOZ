import { NextRequest } from "next/server";
import { handler } from "@/lib/api";
import { ApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { employeeSchema } from "@/lib/validations";
import { audit } from "@/lib/audit";

type Ctx = { params: Promise<{ id: string }> };

async function findEmployee(id: string, companyId: string) {
  const employee = await prisma.employee.findFirst({ where: { id, companyId } });
  if (!employee) throw new ApiError(404, "Employee not found");
  return employee;
}

export const GET = handler(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  const employee = await prisma.employee.findFirst({
    where: { id, companyId: user.companyId },
    include: {
      assignments: {
        include: { job: { include: { client: { select: { companyName: true } } } } },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
      attendances: { orderBy: { checkIn: "desc" }, take: 20 },
    },
  });
  if (!employee) throw new ApiError(404, "Employee not found");
  return employee;
});

export const PATCH = handler(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireUser("MANAGER");
  const { id } = await params;
  await findEmployee(id, user.companyId);
  const data = employeeSchema.partial().parse(await req.json());

  const employee = await prisma.employee.update({
    where: { id },
    data: { ...data, email: data.email || null },
  });

  await audit({
    companyId: user.companyId,
    userId: user.id,
    action: "employee.updated",
    entity: "Employee",
    entityId: employee.id,
    metadata: { name: `${employee.firstName} ${employee.lastName}` },
  });

  return employee;
});

export const DELETE = handler(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireUser("ADMIN");
  const { id } = await params;
  const employee = await findEmployee(id, user.companyId);

  await prisma.employee.delete({ where: { id } });

  await audit({
    companyId: user.companyId,
    userId: user.id,
    action: "employee.deleted",
    entity: "Employee",
    entityId: id,
    metadata: { name: `${employee.firstName} ${employee.lastName}` },
  });

  return { ok: true };
});
