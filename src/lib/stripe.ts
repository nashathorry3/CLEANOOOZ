import "server-only";
import Stripe from "stripe";

let stripeClient: Stripe | null = null;

/** Lazily constructed so builds succeed without Stripe credentials. */
export function getStripe(): Stripe {
  if (!stripeClient) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("STRIPE_SECRET_KEY is not configured");
    stripeClient = new Stripe(key);
  }
  return stripeClient;
}
