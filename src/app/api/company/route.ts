import { NextRequest } from "next/server";
import { handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { companySchema } from "@/lib/validations";
import { audit } from "@/lib/audit";

export const GET = handler(async () => {
  const user = await requireUser();
  return prisma.company.findUniqueOrThrow({ where: { id: user.companyId } });
});

export const PATCH = handler(async (req: NextRequest) => {
  const user = await requireUser("ADMIN");
  const data = companySchema.partial().parse(await req.json());

  const company = await prisma.company.update({
    where: { id: user.companyId },
    data: { ...data, email: data.email || null },
  });

  await audit({
    companyId: user.companyId,
    userId: user.id,
    action: "company.updated",
    entity: "Company",
    entityId: company.id,
  });

  return company;
});
