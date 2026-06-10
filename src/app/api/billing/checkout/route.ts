import { NextRequest } from "next/server";
import { handler } from "@/lib/api";
import { ApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";
import { PLANS, getStripePriceId } from "@/lib/plans";
import { checkoutSchema } from "@/lib/validations";

/** POST /api/billing/checkout – create a Stripe Checkout session for a plan. */
export const POST = handler(async (req: NextRequest) => {
  const user = await requireUser("ADMIN");
  const { plan: planId } = checkoutSchema.parse(await req.json());

  const plan = PLANS.find((p) => p.id === planId);
  const priceId = plan && getStripePriceId(plan);
  if (!plan || !priceId) throw new ApiError(500, "Plan is not configured");

  const stripe = getStripe();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  let subscription = await prisma.subscription.findUnique({
    where: { companyId: user.companyId },
  });

  let customerId = subscription?.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      name: user.company.name,
      metadata: { companyId: user.companyId },
    });
    customerId = customer.id;
    subscription = await prisma.subscription.upsert({
      where: { companyId: user.companyId },
      create: { companyId: user.companyId, stripeCustomerId: customerId },
      update: { stripeCustomerId: customerId },
    });
  }

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "subscription",
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${appUrl}/billing?success=1`,
    cancel_url: `${appUrl}/billing?canceled=1`,
    subscription_data: { metadata: { companyId: user.companyId } },
    metadata: { companyId: user.companyId },
  });

  return { url: session.url };
});
