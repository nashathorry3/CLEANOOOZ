import { NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";
import { handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { employeeSchema } from "@/lib/validations";
import { audit } from "@/lib/audit";

export const GET = handler(async (req: NextRequest) => {
  const user = await requireUser();
  const { searchParams } = req.nextUrl;
  const search = searchParams.get("search")?.trim();
  const status = searchParams.get("status");

  const where: Prisma.EmployeeWhereInput = {
    companyId: user.companyId,
    ...(status && status !== "all"
      ? { status: status as Prisma.EmployeeWhereInput["status"] }
      : {}),
    ...(search && {
      OR: [
        { firstName: { contains: search, mode: "insensitive" } },
        { lastName: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { position: { contains: search, mode: "insensitive" } },
      ],
    }),
  };

  return prisma.employee.findMany({
    where,
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });
});

export const POST = handler(async (req: NextRequest) => {
  const user = await requireUser("MANAGER");
  const data = employeeSchema.parse(await req.json());

  const employee = await prisma.employee.create({
    data: { ...data, email: data.email || null, companyId: user.companyId },
  });

  await audit({
    companyId: user.companyId,
    userId: user.id,
    action: "employee.created",
    entity: "Employee",
    entityId: employee.id,
    metadata: { name: `${employee.firstName} ${employee.lastName}` },
  });

  return employee;
});
