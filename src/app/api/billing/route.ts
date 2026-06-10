import { handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** GET /api/billing – current subscription state. */
export const GET = handler(async () => {
  const user = await requireUser();
  return prisma.subscription.findUnique({
    where: { companyId: user.companyId },
  });
});
