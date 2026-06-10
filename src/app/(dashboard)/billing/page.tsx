"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import type { SubscriptionPlan, SubscriptionStatus } from "@prisma/client";
import { api } from "@/lib/fetcher";
import { formatDate } from "@/lib/utils";
import { PLANS } from "@/lib/plans";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type Subscription = {
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  stripeCustomerId: string | null;
} | null;

const STATUS_KEYS: Record<SubscriptionStatus, string> = {
  ACTIVE: "statusActive",
  TRIALING: "statusTrialing",
  PAST_DUE: "statusPastDue",
  CANCELED: "statusCanceled",
  INCOMPLETE: "statusPastDue",
};

export default function BillingPage() {
  const t = useTranslations();
  const locale = useLocale();

  const { data: subscription, isLoading } = useQuery({
    queryKey: ["billing"],
    queryFn: () => api<Subscription>("/api/billing"),
  });

  const checkoutMutation = useMutation({
    mutationFn: (plan: string) =>
      api<{ url: string }>("/api/billing/checkout", { method: "POST", json: { plan } }),
    onSuccess: ({ url }) => {
      if (url) window.location.href = url;
    },
    onError: (e) => toast.error(e.message),
  });

  const portalMutation = useMutation({
    mutationFn: () => api<{ url: string }>("/api/billing/portal", { method: "POST" }),
    onSuccess: ({ url }) => {
      if (url) window.location.href = url;
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div>
      <PageHeader title={t("billing.title")} />

      <Card className="mb-6 max-w-2xl">
        <CardHeader>
          <CardTitle>{t("billing.currentPlan")}</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-12 w-full" />
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="text-lg font-semibold">
                  {subscription?.plan === "TRIAL"
                    ? t("billing.trial")
                    : (PLANS.find((p) => p.id === subscription?.plan)?.name ??
                      t("billing.trial"))}
                </span>
                {subscription && (
                  <Badge
                    variant={
                      subscription.status === "ACTIVE" ||
                      subscription.status === "TRIALING"
                        ? "success"
                        : "destructive"
                    }
                  >
                    {t(`billing.${STATUS_KEYS[subscription.status]}`)}
                  </Badge>
                )}
              </div>
              <div className="text-sm text-muted-foreground">
                {subscription?.plan === "TRIAL" && subscription.trialEndsAt && (
                  <span>
                    {t("billing.trialEnds", {
                      date: formatDate(subscription.trialEndsAt, locale),
                    })}
                  </span>
                )}
                {subscription?.currentPeriodEnd && subscription.plan !== "TRIAL" && (
                  <span>
                    {t("billing.renewsAt", {
                      date: formatDate(subscription.currentPeriodEnd, locale),
                    })}
                  </span>
                )}
              </div>
              {subscription?.stripeCustomerId && (
                <Button
                  variant="outline"
                  onClick={() => portalMutation.mutate()}
                  disabled={portalMutation.isPending}
                >
                  <ExternalLink />
                  {t("billing.manageBilling")}
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-3">
        {PLANS.map((plan) => {
          const isCurrent = subscription?.plan === plan.id;
          return (
            <Card key={plan.id} className={isCurrent ? "border-primary" : ""}>
              <CardHeader>
                <CardTitle>{plan.name}</CardTitle>
                <CardDescription>
                  <span className="text-2xl font-bold text-foreground">
                    €{plan.priceMonthly}
                  </span>
                  {t("billing.perMonth")}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2 text-sm">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                      {t(feature)}
                    </li>
                  ))}
                </ul>
                <Button
                  className="w-full"
                  variant={isCurrent ? "secondary" : "default"}
                  disabled={isCurrent || checkoutMutation.isPending}
                  onClick={() => checkoutMutation.mutate(plan.id)}
                >
                  {isCurrent ? t("billing.currentPlan") : t("billing.choosePlan")}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
