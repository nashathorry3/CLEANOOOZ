import type { SubscriptionPlan } from "@prisma/client";

export const TRIAL_DAYS = 14;

export type PlanDefinition = {
  id: Exclude<SubscriptionPlan, "TRIAL">;
  name: string;
  priceMonthly: number; // EUR
  maxEmployees: number;
  stripePriceEnv: string;
  features: string[];
};

export const PLANS: PlanDefinition[] = [
  {
    id: "BASIC",
    name: "Basic",
    priceMonthly: 29,
    maxEmployees: 5,
    stripePriceEnv: "STRIPE_PRICE_BASIC",
    features: ["plan.feature.employees5", "plan.feature.core", "plan.feature.invoices"],
  },
  {
    id: "TEAM",
    name: "Team",
    priceMonthly: 79,
    maxEmployees: 15,
    stripePriceEnv: "STRIPE_PRICE_TEAM",
    features: [
      "plan.feature.employees15",
      "plan.feature.core",
      "plan.feature.invoices",
      "plan.feature.reports",
      "plan.feature.attendance",
    ],
  },
  {
    id: "BUSINESS",
    name: "Business",
    priceMonthly: 149,
    maxEmployees: 30,
    stripePriceEnv: "STRIPE_PRICE_BUSINESS",
    features: [
      "plan.feature.employees30",
      "plan.feature.core",
      "plan.feature.invoices",
      "plan.feature.reports",
      "plan.feature.attendance",
      "plan.feature.priority",
    ],
  },
];

export function getPlanByPriceId(priceId: string): PlanDefinition | undefined {
  return PLANS.find((p) => process.env[p.stripePriceEnv] === priceId);
}

export function getStripePriceId(plan: PlanDefinition): string | undefined {
  return process.env[plan.stripePriceEnv];
}
