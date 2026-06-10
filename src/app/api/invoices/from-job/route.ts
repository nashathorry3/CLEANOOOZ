import { NextRequest } from "next/server";
import { addDays } from "date-fns";
import { z } from "zod";
import { handler } from "@/lib/api";
import { ApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { nextInvoiceNumber } from "@/lib/invoice-number";
import { audit } from "@/lib/audit";

const schema = z.object({ jobId: z.string().min(1) });

/** POST /api/invoices/from-job – convert a completed job into a draft invoice. */
export const POST = handler(async (req: NextRequest) => {
  const user = await requireUser("MANAGER");
  const { jobId } = schema.parse(await req.json());

  const job = await prisma.job.findFirst({
    where: { id: jobId, companyId: user.companyId },
    include: { client: true, invoiceItems: true },
  });
  if (!job) throw new ApiError(404, "Job not found");
  if (job.status !== "COMPLETED") {
    throw new ApiError(400, "Only completed jobs can be invoiced");
  }
  if (job.invoiceItems.length > 0) {
    throw new ApiError(409, "Job has already been invoiced");
  }

  const company = await prisma.company.findUniqueOrThrow({
    where: { id: user.companyId },
  });
  const vatRate = Number(company.vatRate);
  const netTotal = Number(job.price ?? 0);
  const vatAmount = Math.round(netTotal * (vatRate / 100) * 100) / 100;

  const invoice = await prisma.$transaction(async (tx) => {
    const number = await nextInvoiceNumber(user.companyId);
    return tx.invoice.create({
      data: {
        companyId: user.companyId,
        clientId: job.clientId,
        number,
        dueDate: addDays(new Date(), 14),
        netTotal,
        vatRate,
        vatAmount,
        grossTotal: Math.round((netTotal + vatAmount) * 100) / 100,
        items: {
          create: [
            {
              description: job.title,
              quantity: 1,
              unitPrice: netTotal,
              amount: netTotal,
              jobId: job.id,
            },
          ],
        },
      },
      include: { items: true, client: true },
    });
  });

  await audit({
    companyId: user.companyId,
    userId: user.id,
    action: "invoice.created_from_job",
    entity: "Invoice",
    entityId: invoice.id,
    metadata: { number: invoice.number, jobId: job.id, jobTitle: job.title },
  });

  return invoice;
});
