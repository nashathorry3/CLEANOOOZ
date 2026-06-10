import { NextRequest } from "next/server";
import { handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** GET /api/activity – audit log / activity timeline for the company. */
export const GET = handler(async (req: NextRequest) => {
  const user = await requireUser("MANAGER");
  const { searchParams } = req.nextUrl;
  const entity = searchParams.get("entity");
  const entityId = searchParams.get("entityId");

  return prisma.auditLog.findMany({
    where: {
      companyId: user.companyId,
      ...(entity && { entity }),
      ...(entityId && { entityId }),
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { user: { select: { name: true } } },
  });
});
