import { NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";
import { handler } from "@/lib/api";
import { ApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { invoiceSchema } from "@/lib/validations";
import { nextInvoiceNumber } from "@/lib/invoice-number";
import { audit } from "@/lib/audit";

export const GET = handler(async (req: NextRequest) => {
  const user = await requireUser("MANAGER");
  const { searchParams } = req.nextUrl;
  const status = searchParams.get("status");
  const search = searchParams.get("search")?.trim();

  const where: Prisma.InvoiceWhereInput = {
    companyId: user.companyId,
    ...(status && status !== "all"
      ? { status: status as Prisma.InvoiceWhereInput["status"] }
      : {}),
    ...(search && {
      OR: [
        { number: { contains: search, mode: "insensitive" } },
        { client: { companyName: { contains: search, mode: "insensitive" } } },
      ],
    }),
  };

  // Flag overdue invoices lazily on read
  await prisma.invoice.updateMany({
    where: {
      companyId: user.companyId,
      status: "SENT",
      dueDate: { lt: new Date() },
    },
    data: { status: "OVERDUE" },
  });

  return prisma.invoice.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      client: { select: { id: true, companyName: true } },
      _count: { select: { items: true } },
    },
  });
});

export const POST = handler(async (req: NextRequest) => {
  const user = await requireUser("MANAGER");
  const data = invoiceSchema.parse(await req.json());

  const client = await prisma.client.findFirst({
    where: { id: data.clientId, companyId: user.companyId },
  });
  if (!client) throw new ApiError(404, "Client not found");

  const company = await prisma.company.findUniqueOrThrow({
    where: { id: user.companyId },
  });
  const vatRate = data.vatRate ?? Number(company.vatRate);

  const items = data.items.map((item) => ({
    ...item,
    jobId: item.jobId || null,
    amount: Math.round(item.quantity * item.unitPrice * 100) / 100,
  }));
  const netTotal = Math.round(items.reduce((s, i) => s + i.amount, 0) * 100) / 100;
  const vatAmount = Math.round(netTotal * (vatRate / 100) * 100) / 100;

  const invoice = await prisma.$transaction(async (tx) => {
    const number = await nextInvoiceNumber(user.companyId);
    return tx.invoice.create({
      data: {
        companyId: user.companyId,
        clientId: data.clientId,
        number,
        dueDate: data.dueDate,
        notes: data.notes ?? null,
        netTotal,
        vatRate,
        vatAmount,
        grossTotal: Math.round((netTotal + vatAmount) * 100) / 100,
        items: { create: items },
      },
      include: { items: true, client: true },
    });
  });

  await audit({
    companyId: user.companyId,
    userId: user.id,
    action: "invoice.created",
    entity: "Invoice",
    entityId: invoice.id,
    metadata: { number: invoice.number, client: client.companyName },
  });

  return invoice;
});
