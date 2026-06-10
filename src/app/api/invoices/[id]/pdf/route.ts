import { NextRequest, NextResponse } from "next/server";
import { handler } from "@/lib/api";
import { ApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { renderInvoicePdf } from "@/lib/pdf/invoice-pdf";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireUser("MANAGER");
  const { id } = await params;

  const invoice = await prisma.invoice.findFirst({
    where: { id, companyId: user.companyId },
    include: { items: true, client: true, company: true },
  });
  if (!invoice) throw new ApiError(404, "Invoice not found");

  const pdf = await renderInvoicePdf(invoice, invoice.company);

  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${invoice.number}.pdf"`,
    },
  });
});
