import { handler } from "@/lib/api";
import { ApiError, requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";

/** POST /api/billing/portal – open the Stripe customer portal. */
export const POST = handler(async () => {
  const user = await requireUser("ADMIN");

  const subscription = await prisma.subscription.findUnique({
    where: { companyId: user.companyId },
  });
  if (!subscription?.stripeCustomerId) {
    throw new ApiError(400, "No billing account yet – choose a plan first");
  }

  const stripe = getStripe();
  const session = await stripe.billingPortal.sessions.create({
    customer: subscription.stripeCustomerId,
    return_url: `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/billing`,
  });

  return { url: session.url };
});
