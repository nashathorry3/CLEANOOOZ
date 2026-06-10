import { NextRequest } from "next/server";
import { handler } from "@/lib/api";
import { ApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { clientSchema } from "@/lib/validations";
import { audit } from "@/lib/audit";

type Ctx = { params: Promise<{ id: string }> };

async function findClient(id: string, companyId: string) {
  const client = await prisma.client.findFirst({ where: { id, companyId } });
  if (!client) throw new ApiError(404, "Client not found");
  return client;
}

export const GET = handler(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  const client = await prisma.client.findFirst({
    where: { id, companyId: user.companyId },
    include: {
      jobs: { orderBy: { scheduledAt: "desc" }, take: 20 },
      _count: { select: { jobs: true, invoices: true } },
    },
  });
  if (!client) throw new ApiError(404, "Client not found");
  return client;
});

export const PATCH = handler(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireUser("MANAGER");
  const { id } = await params;
  await findClient(id, user.companyId);
  const data = clientSchema.partial().parse(await req.json());

  const client = await prisma.client.update({
    where: { id },
    data: { ...data, email: data.email || null },
  });

  await audit({
    companyId: user.companyId,
    userId: user.id,
    action: "client.updated",
    entity: "Client",
    entityId: client.id,
    metadata: { companyName: client.companyName },
  });

  return client;
});

export const DELETE = handler(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireUser("MANAGER");
  const { id } = await params;
  const client = await findClient(id, user.companyId);

  await prisma.client.delete({ where: { id } });

  await audit({
    companyId: user.companyId,
    userId: user.id,
    action: "client.deleted",
    entity: "Client",
    entityId: id,
    metadata: { companyName: client.companyName },
  });

  return { ok: true };
});
