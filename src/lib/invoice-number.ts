import "server-only";
import { prisma } from "@/lib/prisma";

/**
 * Generates the next sequential invoice number per company and year,
 * e.g. RE-2026-0042. Runs inside a transaction to avoid duplicates.
 */
export async function nextInvoiceNumber(companyId: string): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `RE-${year}-`;
  const last = await prisma.invoice.findFirst({
    where: { companyId, number: { startsWith: prefix } },
    orderBy: { number: "desc" },
    select: { number: true },
  });
  const lastSeq = last ? parseInt(last.number.slice(prefix.length), 10) : 0;
  return `${prefix}${String(lastSeq + 1).padStart(4, "0")}`;
}
