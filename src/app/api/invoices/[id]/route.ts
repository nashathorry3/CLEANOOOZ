import { NextRequest } from "next/server";
import { handler } from "@/lib/api";
import { ApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { invoiceUpdateSchema } from "@/lib/validations";
import { audit } from "@/lib/audit";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireUser("MANAGER");
  const { id } = await params;
  const invoice = await prisma.invoice.findFirst({
    where: { id, companyId: user.companyId },
    include: { items: { include: { job: true } }, client: true },
  });
  if (!invoice) throw new ApiError(404, "Invoice not found");
  return invoice;
});

export const PATCH = handler(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireUser("MANAGER");
  const { id } = await params;
  const existing = await prisma.invoice.findFirst({
    where: { id, companyId: user.companyId },
  });
  if (!existing) throw new ApiError(404, "Invoice not found");

  const data = invoiceUpdateSchema.parse(await req.json());

  const invoice = await prisma.invoice.update({
    where: { id },
    data: {
      ...data,
      ...(data.status === "SENT" && !existing.sentAt && { sentAt: new Date() }),
      ...(data.status === "PAID" && { paidAt: new Date() }),
    },
    include: { items: true, client: true },
  });

  await audit({
    companyId: user.companyId,
    userId: user.id,
    action:
      data.status && data.status !== existing.status
        ? `invoice.${data.status.toLowerCase()}`
        : "invoice.updated",
    entity: "Invoice",
    entityId: invoice.id,
    metadata: { number: invoice.number },
  });

  return invoice;
});

export const DELETE = handler(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireUser("MANAGER");
  const { id } = await params;
  const invoice = await prisma.invoice.findFirst({
    where: { id, companyId: user.companyId },
  });
  if (!invoice) throw new ApiError(404, "Invoice not found");
  if (invoice.status === "PAID") {
    throw new ApiError(400, "Paid invoices cannot be deleted");
  }

  await prisma.invoice.delete({ where: { id } });

  await audit({
    companyId: user.companyId,
    userId: user.id,
    action: "invoice.deleted",
    entity: "Invoice",
    entityId: id,
    metadata: { number: invoice.number },
  });

  return { ok: true };
});
