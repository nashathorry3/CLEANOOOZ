import { NextRequest } from "next/server";
import { z } from "zod";
import { handler } from "@/lib/api";
import { requireUser } from "@/lib/auth";

const schema = z.object({
  propertyType: z.enum(["office", "apartment", "house", "industrial", "other"]),
  areaSqm: z.coerce.number().min(1).max(100000),
  frequency: z.enum(["once", "weekly", "biweekly", "monthly"]),
  notes: z.string().max(2000).optional(),
});

/**
 * AI quotation generator – placeholder implementation.
 *
 * Returns a deterministic rule-based estimate today. Swap the body for an
 * LLM API call to generate tailored quotes from the same inputs; the
 * request/response contract is already stable for the frontend.
 */
export const POST = handler(async (req: NextRequest) => {
  await requireUser("MANAGER");
  const input = schema.parse(await req.json());

  const baseRatePerSqm: Record<typeof input.propertyType, number> = {
    office: 0.45,
    apartment: 0.6,
    house: 0.55,
    industrial: 0.35,
    other: 0.5,
  };
  const frequencyDiscount: Record<typeof input.frequency, number> = {
    once: 1,
    weekly: 0.8,
    biweekly: 0.85,
    monthly: 0.9,
  };

  const net =
    Math.round(
      input.areaSqm *
        baseRatePerSqm[input.propertyType] *
        frequencyDiscount[input.frequency] *
        100
    ) / 100;

  return {
    estimatedNetPrice: Math.max(net, 49),
    currency: "EUR",
    assumptions: [
      "Rule-based placeholder estimate – not AI-generated yet",
      `Base rate for ${input.propertyType}: ${baseRatePerSqm[input.propertyType]} €/m²`,
      `Frequency factor (${input.frequency}): ${frequencyDiscount[input.frequency]}`,
    ],
  };
});
