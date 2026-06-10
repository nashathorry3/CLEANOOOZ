import { NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";
import { handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { clientSchema } from "@/lib/validations";
import { audit } from "@/lib/audit";

export const GET = handler(async (req: NextRequest) => {
  const user = await requireUser();
  const { searchParams } = req.nextUrl;
  const search = searchParams.get("search")?.trim();
  const status = searchParams.get("status"); // active | inactive | all

  const where: Prisma.ClientWhereInput = {
    companyId: user.companyId,
    ...(status === "active" && { isActive: true }),
    ...(status === "inactive" && { isActive: false }),
    ...(search && {
      OR: [
        { companyName: { contains: search, mode: "insensitive" } },
        { contactPerson: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { city: { contains: search, mode: "insensitive" } },
      ],
    }),
  };

  return prisma.client.findMany({
    where,
    orderBy: { companyName: "asc" },
    include: { _count: { select: { jobs: true } } },
  });
});

export const POST = handler(async (req: NextRequest) => {
  const user = await requireUser("MANAGER");
  const data = clientSchema.parse(await req.json());

  const client = await prisma.client.create({
    data: { ...data, email: data.email || null, companyId: user.companyId },
  });

  await audit({
    companyId: user.companyId,
    userId: user.id,
    action: "client.created",
    entity: "Client",
    entityId: client.id,
    metadata: { companyName: client.companyName },
  });

  return client;
});
