import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import type { SubscriptionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";
import { getPlanByPriceId } from "@/lib/plans";

export const runtime = "nodejs";

function mapStatus(status: Stripe.Subscription.Status): SubscriptionStatus {
  switch (status) {
    case "active":
      return "ACTIVE";
    case "trialing":
      return "TRIALING";
    case "past_due":
    case "unpaid":
      return "PAST_DUE";
    case "canceled":
      return "CANCELED";
    default:
      return "INCOMPLETE";
  }
}

async function syncSubscription(sub: Stripe.Subscription) {
  const companyId = sub.metadata.companyId;
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;

  const existing = companyId
    ? await prisma.subscription.findUnique({ where: { companyId } })
    : await prisma.subscription.findUnique({
        where: { stripeCustomerId: customerId },
      });
  if (!existing) {
    console.error("[stripe] no subscription record for customer", customerId);
    return;
  }

  const priceId = sub.items.data[0]?.price.id;
  const plan = priceId ? getPlanByPriceId(priceId) : undefined;
  const periodEnd = sub.items.data[0]?.current_period_end;

  await prisma.subscription.update({
    where: { id: existing.id },
    data: {
      stripeCustomerId: customerId,
      stripeSubscriptionId: sub.id,
      status: mapStatus(sub.status),
      ...(plan && { plan: plan.id }),
      currentPeriodEnd: periodEnd ? new Date(periodEnd * 1000) : null,
      cancelAtPeriodEnd: sub.cancel_at_period_end,
    },
  });
}

export async function POST(req: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Webhook not configured" }, { status: 500 });
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(await req.text(), signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        await syncSubscription(event.data.object);
        break;
      case "checkout.session.completed": {
        const session = event.data.object;
        if (session.subscription) {
          const sub = await getStripe().subscriptions.retrieve(
            typeof session.subscription === "string"
              ? session.subscription
              : session.subscription.id
          );
          await syncSubscription(sub);
        }
        break;
      }
      default:
        break;
    }
  } catch (error) {
    console.error("[stripe] webhook handling failed", error);
    return NextResponse.json({ error: "Handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
